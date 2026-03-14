# Build stage
FROM eclipse-temurin:17-jdk-alpine AS builder
WORKDIR /build

# Copy pom and download dependencies (cached unless pom changes)
COPY pom.xml .
RUN apk add --no-cache maven && \
    mvn dependency:go-offline -B

# Build artifact
COPY src ./src
RUN mvn package -DskipTests -B

# Runtime stage
FROM eclipse-temurin:17-jre-alpine
RUN apk add --no-cache wget && \
    addgroup -g 1000 app && adduser -u 1000 -G app -D app
WORKDIR /app

# Create upload dir for file storage
RUN mkdir -p /app/uploads && chown -R app:app /app

COPY --from=builder /build/target/*.jar app.jar
USER app

EXPOSE 8082
ENTRYPOINT ["java", "-jar", "app.jar"]
