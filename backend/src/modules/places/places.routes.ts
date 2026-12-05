import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { prisma } from '../../config/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import {
  fetchGoogleRoute,
  getTravelModeForVehicle,
  type GoogleTravelMode,
} from '../../services/routes.service.js';

export const placesRouter = Router();
placesRouter.use(requireAuth);

const savedPlaceSchema = z.object({
  label: z.string().min(1).max(40),
  address: z.string().min(3).max(255),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  isDefault: z.boolean().optional(),
});

const recentLocationSchema = z.object({
  title: z.string().min(1).max(120),
  subtitle: z.string().min(1).max(255),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

placesRouter.get('/saved', async (req, res, next) => {
  try {
    const places = await prisma.savedPlace.findMany({
      where: { userId: req.user!.sub },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    res.json({ success: true, data: places });
  } catch (err) {
    next(err);
  }
});

placesRouter.post('/saved', validateBody(savedPlaceSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof savedPlaceSchema>;
    const place = await prisma.savedPlace.create({
      data: { ...body, userId: req.user!.sub },
    });
    res.status(201).json({ success: true, data: place });
  } catch (err) {
    next(err);
  }
});

placesRouter.patch('/saved/:id', validateBody(savedPlaceSchema.partial()), async (req, res, next) => {
  try {
    const existing = await prisma.savedPlace.findFirst({
      where: { id: String(req.params.id), userId: req.user!.sub },
    });
    if (!existing) throw new AppError('Saved place not found', 404, 'NOT_FOUND');

    const updated = await prisma.savedPlace.update({
      where: { id: existing.id },
      data: req.body,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/autocomplete', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const lat = Number(req.query.lat || 17.4435);
    const lng = Number(req.query.lng || 78.3772);
    if (q.length < 2) {
      res.json({ success: true, data: [] });
      return;
    }

    if (env.GOOGLE_MAPS_API_KEY) {
      // Try Google Places API (New)
      const newPlacesRes = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.GOOGLE_MAPS_API_KEY,
        },
        body: JSON.stringify({
          input: q,
          includedRegionCodes: ['in'],
          locationBias: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: 50000,
            },
          },
        }),
      });

      if (newPlacesRes.ok) {
        const newData = (await newPlacesRes.json()) as {
          suggestions?: {
            placePrediction?: {
              placeId: string;
              text?: { text?: string };
              structuredFormat?: {
                mainText?: { text?: string };
                secondaryText?: { text?: string };
              };
            };
          }[];
        };

        const items = (newData.suggestions || [])
          .map((s) => s.placePrediction)
          .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId));

        if (items.length > 0) {
          res.json({
            success: true,
            data: items.map((p) => ({
              placeId: p.placeId,
              title: p.structuredFormat?.mainText?.text || p.text?.text || '',
              subtitle: p.structuredFormat?.secondaryText?.text || p.text?.text || '',
              description: p.text?.text || p.structuredFormat?.mainText?.text || '',
            })),
          });
          return;
        }
      }

      // Fallback to legacy Places Autocomplete
      const url = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
      url.searchParams.set('input', q);
      url.searchParams.set('location', `${lat},${lng}`);
      url.searchParams.set('radius', '50000');
      url.searchParams.set('components', 'country:in');
      url.searchParams.set('key', env.GOOGLE_MAPS_API_KEY);

      const gRes = await fetch(url.toString());
      const gData = (await gRes.json()) as {
        status?: string;
        predictions?: {
          place_id: string;
          description: string;
          structured_formatting?: { main_text?: string; secondary_text?: string };
        }[];
      };

      if (gData.status === 'OK' && gData.predictions) {
        res.json({
          success: true,
          data: gData.predictions.map((p) => ({
            placeId: p.place_id,
            title: p.structured_formatting?.main_text || p.description,
            subtitle: p.structured_formatting?.secondary_text || p.description,
            description: p.description,
          })),
        });
        return;
      }
    }

    // Fallback to OpenStreetMap Nominatim
    const osmUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=6&q=${encodeURIComponent(q)}`;
    const osmRes = await fetch(osmUrl, { headers: { 'User-Agent': 'BacrideApp/1.0' } });
    const osmData = (await osmRes.json()) as { display_name: string; lat: string; lon: string }[];
    res.json({
      success: true,
      data: osmData.map((item, idx) => {
        const parts = item.display_name.split(',');
        return {
          placeId: `osm:${item.lat},${item.lon}:${idx}`,
          title: parts[0]?.trim() || item.display_name,
          subtitle: parts.slice(1, 4).join(',').trim(),
          description: item.display_name,
          lat: Number(item.lat),
          lng: Number(item.lon),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/details', async (req, res, next) => {
  try {
    const placeId = String(req.query.placeId || '').trim();
    if (!placeId) throw new AppError('placeId is required', 400, 'BAD_REQUEST');

    if (placeId.startsWith('osm:')) {
      const [, coords] = placeId.split(':');
      const [latStr, lngStr] = (coords || '').split(',');
      res.json({
        success: true,
        data: { lat: Number(latStr), lng: Number(lngStr), address: String(req.query.address || '') },
      });
      return;
    }

    if (!env.GOOGLE_MAPS_API_KEY) {
      throw new AppError('Google Maps API key not configured', 503, 'CONFIG_MISSING');
    }

    // Try Google Places API (New)
    const newDetailsRes = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          'X-Goog-Api-Key': env.GOOGLE_MAPS_API_KEY,
          'X-Goog-FieldMask': 'formattedAddress,location,displayName',
        },
      }
    );

    if (newDetailsRes.ok) {
      const d = (await newDetailsRes.json()) as {
        formattedAddress?: string;
        displayName?: { text?: string };
        location?: { latitude?: number; longitude?: number };
      };
      if (d.location?.latitude !== undefined && d.location?.longitude !== undefined) {
        res.json({
          success: true,
          data: {
            lat: d.location.latitude,
            lng: d.location.longitude,
            address: d.formattedAddress || d.displayName?.text || '',
          },
        });
        return;
      }
    }

    const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
    url.searchParams.set('place_id', placeId);
    url.searchParams.set('fields', 'formatted_address,geometry,name');
    url.searchParams.set('key', env.GOOGLE_MAPS_API_KEY);

    const gRes = await fetch(url.toString());
    const gData = (await gRes.json()) as {
      result?: {
        name?: string;
        formatted_address?: string;
        geometry?: { location?: { lat: number; lng: number } };
      };
    };

    const loc = gData.result?.geometry?.location;
    if (!loc) throw new AppError('Place details not found', 404, 'NOT_FOUND');

    res.json({
      success: true,
      data: {
        lat: loc.lat,
        lng: loc.lng,
        address: gData.result?.formatted_address || gData.result?.name || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/reverse', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      throw new AppError('Valid lat and lng required', 400, 'BAD_REQUEST');
    }

    if (env.GOOGLE_MAPS_API_KEY) {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${env.GOOGLE_MAPS_API_KEY}`;
      const gRes = await fetch(url);
      const gData = (await gRes.json()) as { results?: { formatted_address: string }[] };
      if (gData.results && gData.results[0]?.formatted_address) {
        res.json({ success: true, data: { address: gData.results[0].formatted_address, lat, lng } });
        return;
      }
    }

    const osmRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { 'User-Agent': 'BacrideApp/1.0' } }
    );
    const osmData = (await osmRes.json()) as { display_name?: string };
    res.json({
      success: true,
      data: { address: osmData.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng },
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/directions', async (req, res, next) => {
  try {
    const originLat = Number(req.query.originLat);
    const originLng = Number(req.query.originLng);
    const destLat = Number(req.query.destLat);
    const destLng = Number(req.query.destLng);
    const rawMode = String(req.query.travelMode || '').toUpperCase();
    const vehicleType = req.query.vehicleType ? String(req.query.vehicleType) : undefined;
    const travelMode: GoogleTravelMode =
      rawMode === 'TWO_WHEELER' || rawMode === 'DRIVE'
        ? (rawMode as GoogleTravelMode)
        : getTravelModeForVehicle(vehicleType);

    const route = await fetchGoogleRoute(originLat, originLng, destLat, destLng, travelMode);
    res.json({ success: true, data: route });
  } catch (err) {
    next(err);
  }
});

placesRouter.delete('/saved/:id', async (req, res, next) => {
  try {
    const existing = await prisma.savedPlace.findFirst({
      where: { id: String(req.params.id), userId: req.user!.sub },
    });
    if (!existing) throw new AppError('Saved place not found', 404, 'NOT_FOUND');

    await prisma.savedPlace.delete({ where: { id: existing.id } });
    res.json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/recent', async (req, res, next) => {
  try {
    const recents = await prisma.recentLocation.findMany({
      where: { userId: req.user!.sub },
      orderBy: [{ isFavorite: 'desc' }, { usedAt: 'desc' }],
      take: 15,
    });
    res.json({ success: true, data: recents });
  } catch (err) {
    next(err);
  }
});

placesRouter.post('/recent', validateBody(recentLocationSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof recentLocationSchema>;
    const created = await prisma.recentLocation.create({
      data: { ...body, userId: req.user!.sub },
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
});

placesRouter.patch('/recent/:id/favorite', async (req, res, next) => {
  try {
    const existing = await prisma.recentLocation.findFirst({
      where: { id: String(req.params.id), userId: req.user!.sub },
    });
    if (!existing) throw new AppError('Location not found', 404, 'NOT_FOUND');

    const updated = await prisma.recentLocation.update({
      where: { id: existing.id },
      data: { isFavorite: !existing.isFavorite },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/autocomplete', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const lat = Number(req.query.lat || 17.4435);
    const lng = Number(req.query.lng || 78.3772);
    if (q.length < 2) {
      res.json({ success: true, data: [] });
      return;
    }

    if (env.GOOGLE_MAPS_API_KEY) {
      // Try Google Places API (New)
      const newPlacesRes = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': env.GOOGLE_MAPS_API_KEY,
        },
        body: JSON.stringify({
          input: q,
          includedRegionCodes: ['in'],
          locationBias: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: 50000,
            },
          },
        }),
      });

      if (newPlacesRes.ok) {
        const newData = (await newPlacesRes.json()) as {
          suggestions?: {
            placePrediction?: {
              placeId: string;
              text?: { text?: string };
              structuredFormat?: {
                mainText?: { text?: string };
                secondaryText?: { text?: string };
              };
            };
          }[];
        };

        const items = (newData.suggestions || [])
          .map((s) => s.placePrediction)
          .filter((p): p is NonNullable<typeof p> => Boolean(p?.placeId));

        if (items.length > 0) {
          res.json({
            success: true,
            data: items.map((p) => ({
              placeId: p.placeId,
              title: p.structuredFormat?.mainText?.text || p.text?.text || '',
              subtitle: p.structuredFormat?.secondaryText?.text || p.text?.text || '',
              description: p.text?.text || p.structuredFormat?.mainText?.text || '',
            })),
          });
          return;
        }
      }

      // Fallback to legacy Places Autocomplete
      const url = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
      url.searchParams.set('input', q);
      url.searchParams.set('location', `${lat},${lng}`);
      url.searchParams.set('radius', '50000');
      url.searchParams.set('components', 'country:in');
      url.searchParams.set('key', env.GOOGLE_MAPS_API_KEY);

      const gRes = await fetch(url.toString());
      const gData = (await gRes.json()) as {
        status?: string;
        predictions?: {
          place_id: string;
          description: string;
          structured_formatting?: { main_text?: string; secondary_text?: string };
        }[];
      };

      if (gData.status === 'OK' && gData.predictions) {
        res.json({
          success: true,
          data: gData.predictions.map((p) => ({
            placeId: p.place_id,
            title: p.structured_formatting?.main_text || p.description,
            subtitle: p.structured_formatting?.secondary_text || p.description,
            description: p.description,
          })),
        });
        return;
      }
    }

    // Fallback to OpenStreetMap Nominatim
    const osmUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=6&q=${encodeURIComponent(q)}`;
    const osmRes = await fetch(osmUrl, { headers: { 'User-Agent': 'BacrideApp/1.0' } });
    const osmData = (await osmRes.json()) as { display_name: string; lat: string; lon: string }[];
    res.json({
      success: true,
      data: osmData.map((item, idx) => {
        const parts = item.display_name.split(',');
        return {
          placeId: `osm:${item.lat},${item.lon}:${idx}`,
          title: parts[0]?.trim() || item.display_name,
          subtitle: parts.slice(1, 4).join(',').trim(),
          description: item.display_name,
          lat: Number(item.lat),
          lng: Number(item.lon),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/details', async (req, res, next) => {
  try {
    const placeId = String(req.query.placeId || '').trim();
    if (!placeId) throw new AppError('placeId is required', 400, 'BAD_REQUEST');

    if (placeId.startsWith('osm:')) {
      const [, coords] = placeId.split(':');
      const [latStr, lngStr] = (coords || '').split(',');
      res.json({
        success: true,
        data: { lat: Number(latStr), lng: Number(lngStr), address: String(req.query.address || '') },
      });
      return;
    }

    if (!env.GOOGLE_MAPS_API_KEY) {
      throw new AppError('Google Maps API key not configured', 503, 'CONFIG_MISSING');
    }

    // Try Google Places API (New)
    const newDetailsRes = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          'X-Goog-Api-Key': env.GOOGLE_MAPS_API_KEY,
          'X-Goog-FieldMask': 'formattedAddress,location,displayName',
        },
      }
    );

    if (newDetailsRes.ok) {
      const d = (await newDetailsRes.json()) as {
        formattedAddress?: string;
        displayName?: { text?: string };
        location?: { latitude?: number; longitude?: number };
      };
      if (d.location?.latitude !== undefined && d.location?.longitude !== undefined) {
        res.json({
          success: true,
          data: {
            lat: d.location.latitude,
            lng: d.location.longitude,
            address: d.formattedAddress || d.displayName?.text || '',
          },
        });
        return;
      }
    }

    const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
    url.searchParams.set('place_id', placeId);
    url.searchParams.set('fields', 'formatted_address,geometry,name');
    url.searchParams.set('key', env.GOOGLE_MAPS_API_KEY);

    const gRes = await fetch(url.toString());
    const gData = (await gRes.json()) as {
      result?: {
        name?: string;
        formatted_address?: string;
        geometry?: { location?: { lat: number; lng: number } };
      };
    };

    const loc = gData.result?.geometry?.location;
    if (!loc) throw new AppError('Place details not found', 404, 'NOT_FOUND');

    res.json({
      success: true,
      data: {
        lat: loc.lat,
        lng: loc.lng,
        address: gData.result?.formatted_address || gData.result?.name || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/reverse', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      throw new AppError('Valid lat and lng required', 400, 'BAD_REQUEST');
    }

    if (env.GOOGLE_MAPS_API_KEY) {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${env.GOOGLE_MAPS_API_KEY}`;
      const gRes = await fetch(url);
      const gData = (await gRes.json()) as { results?: { formatted_address: string }[] };
      if (gData.results && gData.results[0]?.formatted_address) {
        res.json({ success: true, data: { address: gData.results[0].formatted_address, lat, lng } });
        return;
      }
    }

    const osmRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
      { headers: { 'User-Agent': 'BacrideApp/1.0' } }
    );
    const osmData = (await osmRes.json()) as { display_name?: string };
    res.json({
      success: true,
      data: { address: osmData.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`, lat, lng },
    });
  } catch (err) {
    next(err);
  }
});

placesRouter.get('/directions', async (req, res, next) => {
  try {
    const originLat = Number(req.query.originLat);
    const originLng = Number(req.query.originLng);
    const destLat = Number(req.query.destLat);
    const destLng = Number(req.query.destLng);
    const rawMode = String(req.query.travelMode || '').toUpperCase();
    const vehicleType = req.query.vehicleType ? String(req.query.vehicleType) : undefined;
    const travelMode: GoogleTravelMode =
      rawMode === 'TWO_WHEELER' || rawMode === 'DRIVE'
        ? (rawMode as GoogleTravelMode)
        : getTravelModeForVehicle(vehicleType);

    const route = await fetchGoogleRoute(originLat, originLng, destLat, destLng, travelMode);
    res.json({ success: true, data: route });
  } catch (err) {
    next(err);
  }
});
