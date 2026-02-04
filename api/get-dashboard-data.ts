import type { VercelRequest, VercelResponse } from '@vercel/node';
import connectToDatabase from './lib/db';
import { User, UsageLog } from './lib/models';
import { verifyToken } from './lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'GET') {
        return res.status(405).send("Method Not Allowed");
    }

    try {
        const authHeader = req.headers.authorization;
        if (!authHeader) {
            return res.status(401).json({ error: "No token provided" });
        }

        const token = authHeader.split(" ")[1];
        const decoded = verifyToken(token);

        if (!decoded) {
            return res.status(401).json({ error: "Invalid token" });
        }

        await connectToDatabase();
        const user = await User.findById(decoded.userId);

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Fetch usage logs for chart
        // Sort by timestamp asc for the chart
        const usageLogs = await UsageLog.find({ userId: user._id })
            .sort({ timestamp: 1 })
            .limit(100);

        return res.status(200).json({
            user: {
                name: user.name,
                email: user.email,
                credits: user.credits,
                company: user.company,
                apiKey: user.apiKey
            },
            usageLogs
        });

    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
}
