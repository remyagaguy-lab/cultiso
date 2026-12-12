const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://redtuedpnhbqziqmyyjc.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createUser() {
  const { data, error } = await supabase.auth.admin.createUser({
    email: 'remyagaguy@gmail.com',
    password: process.env.MOT_DE_PASSE_TEMPORAIRE,
    email_confirm: true,
  });

  if (error) {
    console.error('Error creating user:', error);
  } else {
    console.log('User created successfully:', data.user.id);
  }
}

createUser();
