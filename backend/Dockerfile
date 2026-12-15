# Étape 1 : Build Maven
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn clean package -Dmaven.test.skip=true -B

# Étape 2 : Runtime léger
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
RUN mkdir -p /var/campusmarket/uploads/photos
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java -Xmx300m -Xms128m -Dserver.port=${PORT:-8080} -jar app.jar"]
