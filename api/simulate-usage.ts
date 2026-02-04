import type { VercelRequest, VercelResponse } from '@vercel/node';
import connectToDatabase from './lib/db';
import { User, UsageLog } from './lib/models';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).send("Method Not Allowed");
    }

    try {
        const apiKey = req.headers['x-api-key'];

        if (!apiKey) {
            return res.status(401).json({ error: "Missing x-api-key header" });
        }

        await connectToDatabase();

        const user = await User.findOne({ apiKey });
        if (!user) {
            return res.status(401).json({ error: "Invalid API Key" });
        }

        if (user.credits <= 0) {
            return res.status(402).json({ error: "Insufficient credits. Please recharge." });
        }

        // Deduct Credit
        user.credits -= 1;
        await user.save();

        // Log Usage
        await UsageLog.create({
            userId: user._id,
            endpoint: '/api/simulate-usage',
            cost: 1,
            timestamp: new Date()
        });

        return res.status(200).json({
            success: true,
            remaining_credits: user.credits,
            message: "Usage simulated. 1 credit deducted."
        });

    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
}
