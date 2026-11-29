# ==============================================================================
# Michael's Private Resort — Spring Boot Microservice Container
# Works for both local Docker Compose (ARG SERVICE_NAME) and Render (ENV SERVICE_NAME + PORT)
# ==============================================================================
FROM maven:3.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build

ARG SERVICE_NAME=""

COPY pom.xml ./
COPY discovery-service/pom.xml ./discovery-service/pom.xml
COPY api-gateway/pom.xml ./api-gateway/pom.xml
COPY auth-service/pom.xml ./auth-service/pom.xml
COPY reservation-service/pom.xml ./reservation-service/pom.xml
COPY payment-service/pom.xml ./payment-service/pom.xml
COPY notification-service/pom.xml ./notification-service/pom.xml
COPY customer-service/pom.xml ./customer-service/pom.xml
COPY operations-service/pom.xml ./operations-service/pom.xml

COPY . .

RUN mkdir -p /app/jars && \
    if [ -n "$SERVICE_NAME" ]; then \
      mvn -pl "$SERVICE_NAME" -am -DskipTests package && \
      cp "${SERVICE_NAME}/target/${SERVICE_NAME}-1.0.0-SNAPSHOT.jar" /app/jars/app.jar; \
    else \
      mvn -DskipTests package && \
      for dir in api-gateway auth-service reservation-service payment-service notification-service customer-service operations-service discovery-service; do \
        cp "${dir}/target/${dir}-1.0.0-SNAPSHOT.jar" "/app/jars/${dir}.jar"; \
      done; \
    fi

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

ARG SERVICE_NAME=""
ENV SERVICE_NAME=${SERVICE_NAME}
ENV JAVA_OPTS="-Xms64m -Xmx256m"

COPY --from=builder /app/jars /app/jars

EXPOSE 8080 8081 8082 8083 8084 8085 8086 8761

ENTRYPOINT ["sh", "-c", "JAR_PATH=/app/jars/app.jar; if [ ! -f \"$JAR_PATH\" ] && [ -n \"$SERVICE_NAME\" ]; then JAR_PATH=\"/app/jars/${SERVICE_NAME}.jar\"; fi; if [ -n \"$PORT\" ]; then exec java $JAVA_OPTS -Dserver.port=$PORT -jar \"$JAR_PATH\"; else exec java $JAVA_OPTS -jar \"$JAR_PATH\"; fi"]
