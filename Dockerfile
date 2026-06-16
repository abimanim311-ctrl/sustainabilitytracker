# Stage 1: Build the application using Maven
FROM maven:3.8.8-openjdk-11 AS build
WORKDIR /app
COPY pom.xml .
# Download dependencies first (cached layer)
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Create the production runtime image
FROM openjdk:11-jre-slim
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar

# Define port fallback (Spring binds to PORT env var if available, else 5000)
ENV PORT=5000
EXPOSE 5000

# Execute the application
ENTRYPOINT ["java", "-Dserver.port=${PORT}", "-jar", "app.jar"]
