const net = require("node:net");
const { spawn } = require("node:child_process");

const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);

const probe = net.createServer();

probe.once("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${port} sudah dipakai. Tutup server/container yang memakai port itu, atau buka http://localhost:${port} jika Docker sudah jalan.`,
    );
    process.exit(1);
  }

  throw error;
});

probe.once("listening", () => {
  probe.close(() => {
    const nextBin = require.resolve("next/dist/bin/next");
    const child = spawn(
      process.execPath,
      [nextBin, "dev", "--hostname", host, "--port", String(port)],
      {
        stdio: "inherit",
      },
    );

    child.on("exit", (code) => {
      process.exit(code ?? 0);
    });
  });
});

probe.listen({
  exclusive: true,
  host,
  port,
});
