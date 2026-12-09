export default async function handler(req, res) {
  const { accessToken } = req.body;

  const r = await fetch("https://api.minepi.com/v2/me", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const user = await r.json();
  console.log("PI_USER", user.uid, user.username);
  res.status(r.status).json(user);
}
