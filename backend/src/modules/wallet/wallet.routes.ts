import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';

export const walletRouter = Router();
walletRouter.use(requireAuth);

const topupSchema = z.object({
  amount: z.number().min(10).max(50000),
  method: z.enum(['UPI', 'CARD', 'NETBANKING']).default('UPI'),
  referenceId: z.string().optional(),
});

walletRouter.get('/', async (req, res, next) => {
  try {
    const wallet = await prisma.wallet.findUnique({
      where: { userId: req.user!.sub },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });
    if (!wallet) throw new AppError('Wallet not found', 404, 'NOT_FOUND');

    res.json({
      success: true,
      data: {
        balance: Number(wallet.balance),
        companyDebt: Number(wallet.companyDebt),
        transactions: wallet.transactions.map((tx) => ({
          ...tx,
          amount: Number(tx.amount),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

walletRouter.post('/topup', validateBody(topupSchema), async (req, res, next) => {
  try {
    const { amount, method, referenceId } = req.body as z.infer<typeof topupSchema>;

    const result = await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId: req.user!.sub } });
      if (!wallet) throw new AppError('Wallet not found', 404, 'NOT_FOUND');

      const updatedWallet = await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { increment: amount } },
      });

      const transaction = await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          title: 'Wallet Top-Up',
          subtitle: `Added via ${method}`,
          amount,
          type: 'CREDIT',
          category: 'TOPUP',
          referenceId,
        },
      });

      return { balance: Number(updatedWallet.balance), transaction };
    });

    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

walletRouter.get('/referral', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: {
        referralCode: true,
        _count: { select: { referrals: true } },
      },
    });
    if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

    res.json({
      success: true,
      data: {
        referralCode: user.referralCode,
        totalReferred: user._count.referrals,
        rewardPerReferral: 50,
      },
    });
  } catch (err) {
    next(err);
  }
});
