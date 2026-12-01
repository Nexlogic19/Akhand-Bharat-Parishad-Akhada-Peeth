import { supabaseAdmin } from './config/supabase.js';

async function testConnection() {
    console.log('Testing Supabase PostgreSQL connection...');

    try {
        const { data, error } = await supabaseAdmin
            .from('admin_profiles')
            .select('id, admin_id, email, is_active, created_at');

        if (error) {
            console.error('❌ Connection or query error:', error.message);
            return;
        }

        console.log('✅ Connection successful!');
        console.log(`Found ${data.length} admin profile(s):`);
        console.table(data);
    } catch (err: unknown) {
        if (err instanceof Error) {
            console.error('❌ Unexpected error:', err.message);
        } else {
            console.error('❌ Unexpected error:', err);
        }
    }
}

testConnection();