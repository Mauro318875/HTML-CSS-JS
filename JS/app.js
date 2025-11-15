import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://sfquthaprlbdqckqxfbp.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNmcXV0aGFwcmxiZHFja3F4ZmJwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3ODUzNjIsImV4cCI6MjA3NTM2MTM2Mn0.bPeJUAxbOfjtDJDczTO0e7en62YT8hdlIKDXPn4bzc0";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- REGISTRO ---
const registerForm = document.getElementById("registerForm");
const registerLoading = document.createElement("div");
registerLoading.id = "registerLoading";
registerLoading.className = "loading-spinner";
registerLoading.style.display = "none";
// Insertar el spinner debajo del botón de registro
registerForm.querySelector("button[type='submit']").insertAdjacentElement("afterend", registerLoading);

if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    registerLoading.style.display = "block"; // mostrar spinner

    // --- Tomar valores del formulario ---
    const name = document.getElementById("registerName").value.trim();
    const lastName = document.getElementById("registerLastName").value.trim();
    const yearValue = document.getElementById("registerYear").value;
    const year = yearValue ? parseInt(yearValue) : null;
    const gender = document.getElementById("registerGender").value;
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const idType = document.getElementById("registerIDType").value;
    const idNumber = document.getElementById("registerIDNumber").value.trim();
    const idPhoto = document.getElementById("registerIDPhoto").files[0];

    // --- Validaciones ---
    if (!name || !lastName || !year || !gender || !email || !password || !idType || !idNumber) {
      alert("❌ Por favor completa todos los campos obligatorios.");
      registerLoading.style.display = "none";
      return;
    }

    if (!idPhoto) {
      alert("❌ Por favor sube una foto del documento.");
      registerLoading.style.display = "none";
      return;
    }

    try {
      // --- Verificar duplicados antes del insert ---
      const { data: existingUser, error: checkError } = await supabase
        .from("pending_users")
        .select("id")
        .or(`email.eq.${email},idNumber.eq.${idNumber}`)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existingUser) {
        alert("⚠️ Ya existe un registro con este correo o número de documento.");
        registerLoading.style.display = "none";
        return;
      }

      // --- Subir la imagen ---
      const fileName = `pendingIDPhotos/${Date.now()}_${idPhoto.name}`;
      const { error: uploadError } = await supabase.storage
        .from("id_photos")
        .upload(fileName, idPhoto);

      if (uploadError) throw uploadError;

      const { data: publicURL } = supabase.storage
        .from("id_photos")
        .getPublicUrl(fileName);

      // --- Insertar usuario en la tabla ---
      const { error: insertError } = await supabase.from("pending_users").insert([
        {
          name,
          lastName,
          year,
          gender,
          email,
          password,
          idType,
          idNumber,
          idPhotoURL: publicURL.publicUrl,
          created_at: new Date().toISOString(), // formato ISO válido
        },
      ]);

      if (insertError) throw insertError;

      alert("✅ Registro enviado para revisión. Te contactaremos pronto.");
      registerForm.reset();

    } catch (err) {
      console.error(err);
      alert("❌ Error: " + (err.details || err.message || err));
    } finally {
      registerLoading.style.display = "none"; // ocultar spinner
    }
  });
}

// --- LOGIN ---
const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      alert("✅ Inicio de sesión exitoso");
      loginForm.reset();
      document.getElementById("loginModal").style.display = "none";

      // Redirigir a index.html
      window.location.href = "index.html";
    } catch (err) {
      console.error(err);
      alert("❌ Error: " + err.message);
    }
  });
}

// --- MODALES ---
const btnLogin = document.getElementById("btnLogin");
const btnRegister = document.getElementById("btnRegister");
const loginModal = document.getElementById("loginModal");
const registerModal = document.getElementById("registerModal");
const closeButtons = document.querySelectorAll(".close");

// Abrir modales
btnLogin.addEventListener("click", () => loginModal.style.display = "flex");
btnRegister.addEventListener("click", () => registerModal.style.display = "flex");

// Cerrar modales con tacha
closeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const modalId = btn.dataset.close;
    document.getElementById(modalId).style.display = "none";
  });
});

// Cerrar modales al hacer clic fuera
window.addEventListener("click", e => {
  if (e.target.classList.contains("modal")) {
    e.target.style.display = "none";
  }
});
