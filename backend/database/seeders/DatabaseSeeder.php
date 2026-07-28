<?php

namespace Database\Seeders;

use App\Models\Payment;
use App\Models\SupportMessage;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->updateOrCreate(
            ['email' => 'admin@powerhouse.local'],
            [
                'name' => 'Admin',
                'password' => Hash::make('admin12345'),
                'role' => 'admin',
            ]
        );

        $sellers = [
            [
                'name' => 'Approved Seller',
                'email' => 'seller@example.com',
                'plan_id' => 'professional',
                'domain' => 'approved-seller',
                'template' => 'modern',
                'method' => 'bkash',
                'transaction_id' => 'BKASH-DEMO-1001',
                'status' => 'approved',
                'admin_message' => 'Payment approved. Your subscription is active.',
            ],
            [
                'name' => 'Pending Seller',
                'email' => 'pending@example.com',
                'plan_id' => 'basic',
                'domain' => 'pending-seller',
                'template' => 'classic',
                'method' => 'nagad',
                'transaction_id' => 'NAGAD-DEMO-2001',
                'status' => 'pending',
                'admin_message' => null,
            ],
            [
                'name' => 'Rejected Seller',
                'email' => 'rejected@example.com',
                'plan_id' => 'enterprise',
                'domain' => 'rejected-seller',
                'template' => 'classic',
                'method' => 'bank',
                'transaction_id' => null,
                'status' => 'rejected',
                'admin_message' => 'Screenshot was unclear. Retry again or contact support.',
            ],
        ];

        foreach ($sellers as $seller) {
            User::query()->updateOrCreate(
                ['email' => $seller['email']],
                [
                    'name' => $seller['name'],
                    'password' => Hash::make('password123'),
                    'role' => 'seller',
                    'domain' => $seller['domain'],
                    'template' => $seller['template'],
                ]
            );

            Payment::query()->updateOrCreate(
                ['email' => $seller['email'], 'transaction_id' => $seller['transaction_id']],
                [
                    'name' => $seller['name'],
                    'plan_id' => $seller['plan_id'],
                    'method' => $seller['method'],
                    'proof_cloudflare_id' => null,
                    'proof_url' => null,
                    'status' => $seller['status'],
                    'admin_message' => $seller['admin_message'],
                ]
            );
        }

        SupportMessage::query()->updateOrCreate(
            ['email' => 'rejected@example.com', 'message' => 'I uploaded the wrong screenshot. Please help me retry.'],
            ['payment_id' => Payment::query()->where('email', 'rejected@example.com')->value('id')]
        );
    }
}
