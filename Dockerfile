# Use Node.js official image
FROM node:20

# Set working directory
WORKDIR /app

# Copy package.json and install dependencies
COPY package.json package-lock.json* ./
RUN npm install

# Copy all frontend files
COPY . .

# Expose Vite default port
EXPOSE 5173

# Command to start Vite dev server
CMD ["npm", "run", "dev"]
