FROM node:22.3.0-alpine AS build
ARG VITE_API_URL
ENV VITE_API_URL=https://escape-room-backend.purpleriver-29f10074.westeurope.azurecontainerapps.io
WORKDIR /app
COPY package*.json ./
ENV NODE_TLS_REJECT_UNAUTHORIZED=0
RUN npm config set strict-ssl false
RUN npm install
COPY . .

RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]