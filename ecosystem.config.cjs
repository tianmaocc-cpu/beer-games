module.exports = {
  apps: [
    {
      name: "beer-games",
      cwd: __dirname,
      script: "server.mjs",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
    },
  ],
};
