const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  "https://redtuedpnhbqziqmyyjc.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function main() {
  const { data, error } = await supabase.from('profiles').select('*').limit(1);
  if (error) {
    console.error("ERREUR:", error.message);
  } else {
    console.log("SUCCES, Table existe:", data);
  }
}

main();
