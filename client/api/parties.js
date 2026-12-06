// Fonction Vercel : GET /api/parties?site=chesscom|lichess&pseudo=xxx
import { repondre } from "./_parties.js"

export default async function handler(req, res) {
  await repondre(req.query ?? {}, res)
}
