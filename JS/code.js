// 📦 code.js — versión corregida

const form = document.querySelector(".upload__all_form");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(form); // recoge todos los campos y archivos automáticamente

  try {
    const res = await fetch("http://localhost:3000/upload-game", {
      method: "POST",
      body: formData, // 👈 No se usa JSON aquí
    });

    const data = await res.json();

    if (data.success) {
      alert("✅ Juego enviado para revisión correctamente.");
      form.reset();
    } else {
      alert("❌ Error al subir el juego: " + data.error);
    }
  } catch (err) {
    console.error("Error al subir el juego:", err);
    alert("❌ Error al subir el juego. Revisa la consola.");
  }
});
