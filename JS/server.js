// server.js — PixelLicense backend (ajustado a tu esquema real)
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';

const app = express();
app.use(cors());
app.use(express.json());

// ---- Supabase ----
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE;
const PORT = process.env.PORT || 3000;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) {
  console.error('❌ Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE en .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);

// ---- Multer ----
const upload = multer({ storage: multer.memoryStorage() });

// Helper: subir a Storage y devolver { path, publicUrl }
async function putObject(bucket, folder, file) {
  const safeName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
  const fullPath = `${folder}/${safeName}`;
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fullPath, file.buffer, { contentType: file.mimetype, upsert: false });
  if (error) throw error;

  const { data: pub } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return { path: data.path, publicUrl: pub?.publicUrl ?? null };
}

// =====================================================
//                     USUARIOS
// =====================================================

app.get('/pending-users', async (_req, res) => {
  try {
    const { data, error } = await supabase.from('pending_users').select('*');
    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    console.error('❌ /pending-users', err);
    res.status(400).json({ error: err.message });
  }
});

app.post('/approve', async (req, res) => {
  const { id, email, password, nombre } = req.body;
  try {
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (authError) throw authError;

    const { error: insErr } = await supabase.from('Users').insert([
      { id: authUser.user.id, name: nombre, email },
    ]);
    if (insErr) throw insErr;

    const { error: delErr } = await supabase.from('pending_users').delete().eq('id', id);
    if (delErr) throw delErr;

    res.json({ success: true });
  } catch (err) {
    console.error('❌ /approve', err);
    res.status(400).json({ error: err.message });
  }
});

app.post('/reject', async (req, res) => {
  const { id } = req.body;
  try {
    const { error } = await supabase.from('pending_users').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error('❌ /reject', err);
    res.status(400).json({ error: err.message });
  }
});

// =====================================================
//                      JUEGOS
// =====================================================

// 📥 SUBIR JUEGO a pending_games (coincide con columnas reales)
app.post(
  '/upload-game',
  upload.fields([
    { name: 'game_image', maxCount: 1 },           // portada (game_imgs, público)
    { name: 'executable_build', maxCount: 1 },
    { name: 'source_code', maxCount: 1 },
    { name: 'game_assets', maxCount: 1 },
    { name: 'tech_docs', maxCount: 1 },
    { name: 'marketing_materials', maxCount: 1 },
    { name: 'license_agreement', maxCount: 1 },
    { name: 'ownership_proof', maxCount: 1 },
    { name: 'third_party_licenses', maxCount: 1 },
    { name: 'integration_docs', maxCount: 1 },
    { name: 'extra_files', maxCount: 20 },         // múltiples
  ]),
  async (req, res) => {
    try {
      const f = req.body;
      const files = req.files || {};

      // 1) Portada (bucket: game_imgs — público) → columna: image_url
      // Usa carpeta 'covers' para mantener el patrón de tus URLs
      let image_url = null;
      if (files['game_image']?.[0]) {
        const { path, publicUrl } = await putObject('game_imgs', 'covers', files['game_image'][0]);
        image_url = publicUrl || `${process.env.SUPABASE_URL}/storage/v1/object/public/game_imgs/${path}`;
      }

      // 2) Deliverables (bucket: deliverables — privado) → columnas de texto con la RUTA
      const delivBucket = 'deliverables';
      const upOrNull = async (name) =>
        files[name]?.[0] ? (await putObject(delivBucket, 'pending', files[name][0])).path : null;

      const executable_build      = await upOrNull('executable_build');
      const source_code           = await upOrNull('source_code');
      const game_assets           = await upOrNull('game_assets');
      const tech_docs             = await upOrNull('tech_docs');
      const marketing_materials   = await upOrNull('marketing_materials');
      const license_agreement     = await upOrNull('license_agreement');
      const ownership_proof       = await upOrNull('ownership_proof');
      const third_party_licenses  = await upOrNull('third_party_licenses');
      const integration_docs      = await upOrNull('integration_docs');

      // extra_files (array) → columna: extra_files (TEXT). Guarda JSON string de rutas.
      let extra_files = null;
      if (files['extra_files']?.length) {
        const paths = [];
        for (const ef of files['extra_files']) {
          const { path } = await putObject(delivBucket, 'pending', ef);
          paths.push(path);
        }
        extra_files = JSON.stringify(paths);
      }

      // 3) Construir registro SOLO con columnas que EXISTEN en pending_games
      const record = {
        // Básicos
        title: f.game_title ?? null,
        short_description: f.short_description ?? null,
        description: f.description ?? null,
        genre: f.genre ?? null,
        monthly_profits: f.monthly_profits ? Number(f.monthly_profits) : null,
        state: f.state ?? null,
        platforms: f.platforms ?? null,
        game_engine: f.game_engine ?? null,
        file_size: f.file_size ? Number(f.file_size) : null,
        min_resolution: f.min_resolution ? Number(f.min_resolution) : null,
        languages: f.languages ?? null,
        players_number: f.players_number ?? null,
        age_rating: f.age_rating ?? null,
        release_date: f.release_date ?? null,
        development_time: f.development_time ? Number(f.development_time) : null,
        developer_notes: f.developer_notes ?? null,

        // Contrato
        price: f.price ? Number(f.price) : null,
        agreement_type: f.agreement_type ?? null,
        contract_duration: f.contract_duration ?? null,
        exclusivity: f.exclusivity ?? null,
        territory: f.territory ?? null,
        modification_rights: f.modification_rights ?? null,
        distribution_rights: f.distribution_rights ?? null,
        commercial_rights: f.commercial_rights ?? null,
        support: f.support ?? null,
        third_party_assets: f.third_party_assets ?? null,
        royalty: f.royalty ? Number(f.royalty) : null,
        extra_conditions: f.extra_conditions ?? null,
        declaration: f.declaration === 'on' ? true : (f.declaration ?? null),

        // Imagen de portada (pública)
        image_url,

        // ENTREGABLES (columnas reales en tu tabla)
        // Texto "deliverables" (en tu base viene como string JSON de rutas "pending/...")
        deliverables: f.deliverables ?? null,
        executable_build,
        source_code,
        game_assets,
        tech_docs,
        marketing_materials,
        license_agreement,
        ownership_proof,
        third_party_licenses,
        integration_docs,
        extra_files,

        // Estado
        status: 'pending',
      };

      const { error } = await supabase.from('pending_games').insert([record]);
      if (error) throw error;

      res.json({ success: true });
    } catch (err) {
      console.error('❌ /upload-game', err);
      res.status(400).json({ error: err.message });
    }
  }
);

// 📄 Detalle de juego por ID
app.get('/games/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('games')
      .select(`
        id, title, short_description, description,
        genre, price, image_url,
        contract_duration, exclusivity, territory,
        commercial_rights, modification_rights, distribution_rights,
        royalty, extra_conditions,
        game_engine, platforms, file_size, min_resolution,
        languages, players_number, age_rating, release_date,
        development_time, developer_notes, support, third_party_assets,
        created_at, status
      `)
      .eq('id', id)
      .single();

    if (error) throw error;
    res.json(data);
  } catch (err) {
    console.error('❌ /games/:id', err);
    res.status(404).json({ error: 'Game not found' });
  }
});


// 📄 Listar juegos pendientes
app.get('/pending-games', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('pending_games')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data ?? []);
  } catch (err) {
    console.error('❌ /pending-games', err);
    res.status(400).json({ error: err.message });
  }
});

// /games (tolerante a status) — DEVUELVE: genre, price, short_description
app.get('/games', async (_req, res) => {
  try {
    const base = supabase
      .from('games')
      .select(`
        id,
        title,
        short_description,
        description,
        genre,
        price,
        image_url,
        contract_duration,
        status,
        created_at
      `)
      .order('created_at', { ascending: false });

    const { data, error } = await base
      .or('status.eq.approved,status.is.null,status.eq.,status.ilike.aprobado%,status.ilike.approve%');
    if (error) throw error;

    res.json(data ?? []);
  } catch (err) {
    console.error('❌ /games', err);
    res.status(400).json({ error: err.message });
  }
});

// /games-all (sin filtros) — DEVUELVE: genre, price, short_description
app.get('/games-all', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('games')
      .select(`
        id,
        title,
        short_description,
        description,
        genre,
        price,
        image_url,
        contract_duration,
        status,
        created_at
      `)
      .order('created_at', { ascending: false });
    if (error) throw error;

    res.json(data ?? []);
  } catch (err) {
    console.error('❌ /games-all', err);
    res.status(400).json({ error: err.message });
  }
});



// ✅ Aprobar: copiar a games (y forzar status = 'approved') y borrar de pending_games
app.post('/approve-game', async (req, res) => {
  const { id } = req.body;
  try {
    const { data: pg, error: e1 } = await supabase.from('pending_games').select('*').eq('id', id).single();
    if (e1) throw e1;

    // Copiar mismas columnas a games, pero asegurando status 'approved'
    const record = { ...pg, status: 'approved' };
    const { error: e2 } = await supabase.from('games').insert([record]);
    if (e2) throw e2;

    const { error: e3 } = await supabase.from('pending_games').delete().eq('id', id);
    if (e3) throw e3;

    res.json({ success: true });
  } catch (err) {
    console.error('❌ /approve-game', err);
    res.status(400).json({ error: err.message });
  }
});

// 🗑️ Rechazar: borrar de pending_games
app.post('/reject-game', async (req, res) => {
  const { id } = req.body;
  try {
    const { error } = await supabase.from('pending_games').delete().eq('id', id);
    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error('❌ /reject-game', err);
    res.status(400).json({ error: err.message });
  }
});

// 🔐 Firmar URL temporal (para deliverables privados)
app.get('/signed-url', async (req, res) => {
  try {
    const { bucket, path, expiresIn = 60 * 30 } = req.query; // por defecto 30 min
    if (!bucket || !path) return res.status(400).json({ error: 'bucket y path son requeridos' });

    const seconds = Number(expiresIn) || 1800;
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(decodeURIComponent(path), seconds);
    if (error) throw error;

    res.json({ url: data.signedUrl });
  } catch (err) {
    console.error('❌ /signed-url', err);
    res.status(400).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
});
