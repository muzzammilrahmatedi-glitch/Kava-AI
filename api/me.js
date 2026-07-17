const { getSessionFromRequest } = require('../lib/auth');

module.exports = async (req, res) => {
  let session;
  try {
    session = getSessionFromRequest(req);
  } catch (err) {
    res.status(500).json({ authenticated: false, message: err.message });
    return;
  }

  if (!session) {
    res.status(200).json({ authenticated: false });
    return;
  }

  res.status(200).json({
    authenticated: true,
    email: session.email,
    name: session.name,
    role: session.role,
  });
};
