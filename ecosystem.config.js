module.exports = {
    apps: [
      {
        name: "pinegen",
        script: "node_modules/next/dist/bin/next",
        args: "start -p 3010",
        cwd: ".",
        instances: 1,
        autorestart: true,
        watch: false,
        env: {
          NODE_ENV: "production"
        }
      },
      {
        name: "pinegen-qa",
        script: "node_modules/next/dist/bin/next",
        args: "start -p 3020",
        cwd: ".",
        instances: 1,
        autorestart: true,
        watch: false,
        env: {
          NODE_ENV: "production"
        }
      }
    ]
  };