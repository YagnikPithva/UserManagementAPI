module.exports = {
  apps: [
    {
      name: 'user-management-api',
      script: 'dist/app.js',
      instances: 'max', // Use all available CPU cores
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development',
        PORT: 3000
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      // Logging
      log_file: './logs/combined.log',
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      
      // Monitoring
      watch: false,
      ignore_watch: ['node_modules', 'logs', 'dist'],
      
      // Auto restart
      autorestart: true,
      max_memory_restart: '1G',
      
      // Graceful shutdown
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000,
      
      // Health check
      health_check_grace_period: 3000,
      
      // Environment variables
      env_file: '.env',
      
      // PM2 specific
      pmx: true,
      source_map_support: true,
      
      // Cluster mode settings
      instance_var: 'INSTANCE_ID',
      
      // Error handling
      max_restarts: 10,
      min_uptime: '10s',
      
      // Cron restart (optional - restart every 24 hours)
      // cron_restart: '0 2 * * *',
    }
  ],
  
  deploy: {
    production: {
      user: 'deploy',
      host: 'your-server.com',
      ref: 'origin/main',
      repo: 'git@github.com:your-username/user-management-api.git',
      path: '/var/www/user-management-api',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};
