const { getSessionFromRequest } = require('../lib/auth');
const { list, put } = require('@vercel/blob');

const PREFIX = 'kava-knowledge-base/';

module.exports = async (req, res) => {
  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Belum login. Silakan login ulang.' });
    return;
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    res.status(500).json({
      error:
        'Vercel Blob belum terhubung. Buka tab Storage di project Vercel, ' +
        'buat Blob store, lalu hubungkan ke project ini (env var ' +
        'BLOB_READ_WRITE_TOKEN akan otomatis muncul).',
    });
    return;
  }

  if (req.method === 'GET') {
    try {
      const { blobs } = await list({ prefix: PREFIX });
      const docs = blobs
        .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
        .map((b) => ({
          name: b.pathname.replace(PREFIX, ''),
          url: b.url,
          size: b.size,
          uploadedAt: b.uploadedAt,
        }));
      res.status(200).json({ documents: docs });
    } catch (err) {
      res.status(500).json({ error: 'Gagal mengambil daftar dokumen: ' + err.message });
    }
    return;
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (!body || typeof body === 'string') {
      try {
        body = JSON.parse(body || '{}');
      } catch {
        body = {};
      }
    }

    const { fileName, contentType, dataBase64 } = body;
    if (!fileName || !dataBase64) {
      res.status(400).json({ error: 'fileName dan dataBase64 wajib diisi.' });
      return;
    }

    try {
      const buffer = Buffer.from(dataBase64, 'base64');
      const blob = await put(PREFIX + fileName, buffer, {
        access: 'public',
        contentType: contentType || 'application/octet-stream',
        addRandomSuffix: true,
      });
      res.status(200).json({
        success: true,
        name: fileName,
        url: blob.url,
        uploadedBy: session.email,
      });
    } catch (err) {
      res.status(500).json({ error: 'Gagal mengunggah dokumen: ' + err.message });
    }
    return;
  }

  res.status(405).json({ error: 'Method not allowed' });
};
