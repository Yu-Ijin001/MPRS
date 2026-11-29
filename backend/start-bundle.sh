#!/bin/sh
set -e

# Single-service mode (local Docker Compose / legacy)
if [ -z "$SERVICE_NAMES" ]; then
  JAR_PATH="/app/jars/app.jar"
  if [ ! -f "$JAR_PATH" ] && [ -n "$SERVICE_NAME" ]; then
    JAR_PATH="/app/jars/${SERVICE_NAME}.jar"
  fi
  if [ -n "$PORT" ]; then
    exec java $JAVA_OPTS -Dserver.port="$PORT" -jar "$JAR_PATH"
  else
    exec java $JAVA_OPTS -jar "$JAR_PATH"
  fi
fi

# Multi-service bundle mode for Render Free 3-container deployment
HAS_GATEWAY=false
OLD_IFS="$IFS"
IFS=','
for svc in $SERVICE_NAMES; do
  svc=$(echo "$svc" | tr -d ' ')
  if [ "$svc" = "api-gateway" ]; then
    HAS_GATEWAY=true
  fi
done
IFS="$OLD_IFS"

PIDS=""
cleanup() {
  for pid in $PIDS; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup INT TERM

if [ "$HAS_GATEWAY" = "true" ]; then
  # Start non-gateway services in background on their default internal ports
  IFS=','
  for svc in $SERVICE_NAMES; do
    svc=$(echo "$svc" | tr -d ' ')
    if [ "$svc" != "api-gateway" ] && [ -n "$svc" ]; then
      echo "[bundle] Starting $svc in background..."
      (
        IFS="$OLD_IFS"
        exec java $JAVA_OPTS -jar "/app/jars/${svc}.jar"
      ) &
      PIDS="$PIDS $!"
      sleep 8
    fi
  done
  IFS="$OLD_IFS"

  # Run api-gateway in foreground on Render's $PORT
  echo "[bundle] Starting api-gateway on port ${PORT:-8080}..."
  exec java $JAVA_OPTS -Dserver.port="${PORT:-8080}" -jar "/app/jars/api-gateway.jar"
else
  # Start all bundled microservices on their default internal ports
  IFS=','
  for svc in $SERVICE_NAMES; do
    svc=$(echo "$svc" | tr -d ' ')
    if [ -n "$svc" ]; then
      echo "[bundle] Starting $svc in background..."
      (
        IFS="$OLD_IFS"
        exec java $JAVA_OPTS -jar "/app/jars/${svc}.jar"
      ) &
      PIDS="$PIDS $!"
      sleep 8
    fi
  done
  IFS="$OLD_IFS"

  # Configure Nginx reverse proxy on Render's $PORT to route by API path
  mkdir -p /run/nginx /etc/nginx/http.d
  cat > /etc/nginx/http.d/default.conf <<EOF
server {
    listen ${PORT:-10000};
    server_name _;

    location /api/v1/auth {
        proxy_pass ${AUTH_SERVICE_URI:-http://127.0.0.1:8081};
        proxy_http_version 1.1;
        proxy_ssl_server_name on;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
    location /api/v1/reservations {
        proxy_pass ${RESERVATION_SERVICE_URI:-http://127.0.0.1:8082};
        proxy_http_version 1.1;
        proxy_ssl_server_name on;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
    location /api/v1/payments {
        proxy_pass ${PAYMENT_SERVICE_URI:-http://127.0.0.1:8083};
        proxy_http_version 1.1;
        proxy_ssl_server_name on;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
    location /api/v1/receipts {
        proxy_pass ${PAYMENT_SERVICE_URI:-http://127.0.0.1:8083};
        proxy_http_version 1.1;
        proxy_ssl_server_name on;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
    location /api/v1/notifications {
        proxy_pass ${NOTIFICATION_SERVICE_URI:-http://127.0.0.1:8084};
        proxy_http_version 1.1;
        proxy_ssl_server_name on;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
    location /api/v1/customers {
        proxy_pass ${CUSTOMER_SERVICE_URI:-http://127.0.0.1:8085};
        proxy_http_version 1.1;
        proxy_ssl_server_name on;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
    location /api/v1/operations {
        proxy_pass ${OPERATIONS_SERVICE_URI:-http://127.0.0.1:8086};
        proxy_http_version 1.1;
        proxy_ssl_server_name on;
        proxy_set_header Host \$proxy_host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
    location / {
        return 200 '{"status":"ok"}';
        add_header Content-Type application/json;
    }
}
EOF

  echo "[bundle] Starting Nginx router on port ${PORT:-10000}..."
  exec nginx -g "daemon off;"
fi
