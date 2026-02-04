import type { VercelRequest, VercelResponse } from '@vercel/node';
import connectToDatabase from './lib/db';
import { User } from './lib/models';
import { verifyToken } from './lib/auth';
import crypto from 'crypto';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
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

        // Generate a new secure API Key
        // Prefix with 'dn_' to make it identifiable (DocuNexus)
        const newKey = 'dn_' + crypto.randomBytes(24).toString('hex');

        user.apiKey = newKey;
        await user.save();

        return res.status(200).json({ apiKey: newKey });

    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
}
