import type { VercelRequest, VercelResponse } from '@vercel/node';
import connectToDatabase from './lib/db';
import { User, UsageLog } from './lib/models';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).send("Method Not Allowed");
    }

    try {
        const adminKey = req.headers['x-admin-key'];

        if (!adminKey || adminKey !== process.env.ADMIN_API_KEY) {
            return res.status(403).json({ error: "Forbidden: Invalid Admin Key" });
        }

        const { email, credits } = req.body || {};

        if (!email || typeof credits !== 'number') {
            return res.status(400).json({ error: "Email and credits (number) required" });
        }

        await connectToDatabase();

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        user.credits = (user.credits || 0) + credits;
        await user.save();

        // Optional: Log this admin action
        await UsageLog.create({
            userId: user._id,
            endpoint: 'ADMIN_CREDIT_UPDATE',
            cost: -credits, // Negative cost means adding credits
            timestamp: new Date()
        });

        return res.status(200).json({
            message: "Credits updated successfully",
            user: { email: user.email, credits: user.credits }
        });

    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
}
