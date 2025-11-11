# Use official Nginx image as base
FROM nginx:latest

# Remove default config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom config
COPY nginx.conf /etc/nginx/conf.d/

# Copy frontend static files
COPY ../frontend /usr/share/nginx/html

EXPOSE 80
