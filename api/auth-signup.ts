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
        const { email, password, name, company } = req.body || {};

        if (!email || !password || !name) {
            return res.status(400).json({ error: "Email, password, and name are required" });
        }

        await connectToDatabase();

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: "User already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            email,
            password: hashedPassword,
            name,
            credits: 50, // Sign up bonus
            company: company || "My Company"
        });

        const token = signToken(newUser._id.toString());

        return res.status(201).json({
            token,
            user: {
                id: newUser._id,
                email: newUser.email,
                name: newUser.name,
                company: newUser.company
            }
        });
    } catch (error: any) {
        return res.status(500).json({ error: error.message });
    }
}
