# Use a Python 3.10 slim base image for a smaller footprint.
FROM python:3.10-slim

# Set the working directory inside the container. All subsequent commands will run from here.
WORKDIR /app

# Copy the requirements file into the container. This step is cached, so it's efficient if dependencies don't change.
COPY requirements.txt .

# Install the Python packages from the requirements file.
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of your application code into the container.
COPY . .

# Expose the port that your FastAPI application will run on.
EXPOSE 8000

# This is the command that Docker will run when the container starts.
# It uses Uvicorn to serve the 'app' instance from your 'server.py' file.
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]