import type { VercelRequest, VercelResponse } from '@vercel/node';
import connectToDatabase from './lib/db';
import { User } from './lib/models';
import bcrypt from 'bcryptjs';
import { signToken } from './lib/auth';

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).send("Method Not Allowed");
    }

    try {
        // Vercel parses JSON body automatically if content-type is json
        const { email, password } = req.body || {};

        if (!email || !password) {
            return res.status(400).json({ error: "Email and password required" });
        }

        await connectToDatabase();

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ error: "Invalid credentials" });
        }

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
            return res.status(400).json({ error: "Invalid credentials" });
        }

        const token = signToken(user._id.toString());

        return res.status(200).json({
            token,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                company: user.company
            }
        });
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
}
