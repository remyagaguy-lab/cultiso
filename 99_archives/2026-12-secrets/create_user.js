const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  "https://redtuedpnhbqziqmyyjc.supabase.co",
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function main() {
  const { data, error } = await supabase.auth.admin.createUser({
    email: "klantomey@gmail.com",
    password: process.env.MOT_DE_PASSE_TEMPORAIRE,
    email_confirm: true,
    user_metadata: {
      full_name: "Testeur Cultiso",
      role: "beta_tester",
    },
  });

  if (error) {
    console.error("ERREUR:", error.message);
  } else {
    console.log("SUCCES: Utilisateur cree, id =", data.user.id);
  }
}

main();
