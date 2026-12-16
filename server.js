import app from "./src/app.js";
import { pool } from "./src/db/pool.js";

const port = Number(process.env.PORT ?? 3000);

const server = app.listen(port, () => {
  console.log(`SirkulaBaca API berjalan di http://localhost:${port}`);
});

// Matikan server dengan rapi saat Ctrl+C
async function tutup() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on("SIGINT", tutup);
process.on("SIGTERM", tutup);
