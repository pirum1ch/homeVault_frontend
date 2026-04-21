# HomeVault - Self-Hosted NAS File Storage

A resilient file storage system for home NAS with guaranteed delivery. Files are buffered locally and asynchronously transferred to NAS with SHA-256 verification and infinite retry on failure.

## Features

- **Guaranteed Delivery**: Files are buffered locally before NAS transfer
- **SHA-256 Verification**: Every file is verified after transfer
- **Infinite Retry**: Failed transfers retry with exponential backoff
- **Crash Recovery**: Pending files are recovered after restart
- **JWT Authentication**: Secure API access
- **File Preview**: Preview images and text files
- **NAS Health Monitoring**: Real-time NAS availability checks
- **Storage Quota Management**: Buffer disk space validation

## Tech Stack

- **Backend**: Java 17, Spring Boot 3.2.3
- **Database**: H2 (dev) / PostgreSQL (prod)
- **NAS Protocol**: SMB via jcifs-ng
- **Security**: JWT (jjwt), Spring Security, BCrypt
- **Build**: Maven

## Quick Start

### Prerequisites

- Java 17+
- Maven 3.6+

### Run the Application

```bash
mvn spring-boot:run -Dspring.profiles.active=local
```

The application starts on `http://localhost:8080`

### Default Credentials

- Username: `admin`
- Password: `admin`

(Configure via `app.admin.username` and `app.admin.password`)

## API Endpoints

### Authentication

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Login with username/password |

**Request:**
```json
{"username": "admin", "password": "admin"}
```

**Response:**
```json
{"token": "eyJhbGciOiJIUzI1NiJ9..."}
```

### File Upload

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/upload` | Upload a file (returns 202 Accepted) |

**Request:** `multipart/form-data` with `file` field

**Response:** `202 Accepted` with `Location: /api/files/{id}`

### File Management

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/files` | List all files |
| GET | `/api/files/{id}` | Get file details |
| GET | `/api/files/{id}/preview` | Preview file content |
| DELETE | `/api/files/{id}` | Delete file |

### Health Checks

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Application health |
| GET | `/health/nas` | NAS availability |

## Configuration

### Profiles

- `local` - Development with H2 database, no HTTPS
- `internet` - Production with PostgreSQL, HTTPS

### Key Configuration Properties

```yaml
# NAS SMB Configuration
nas:
  smb:
    host: ${NAS_HOST:192.168.1.100}
    share: ${NAS_SHARE:files}
    username: ${NAS_USER:guest}
    password: ${NAS_PASS:guest}
  buffer-dir: ${BUFFER_DIR:./upload_buffer}
  retry:
    initial-delay-ms: 30000
    max-delay-ms: 900000  # 15 minutes
    multiplier: 2

# JWT Configuration
homevault:
  security:
    jwt-secret: ${JWT_SECRET:change-this-to-a-very-long-secret}
    jwt-expiration-ms: 86400000  # 24 hours

# Admin User
app:
  admin:
    username: admin
    password: admin
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NAS_HOST` | NAS hostname | 192.168.1.100 |
| `NAS_SHARE` | SMB share name | files |
| `NAS_USER` | SMB username | guest |
| `NAS_PASS` | SMB password | guest |
| `BUFFER_DIR` | Local buffer directory | ./upload_buffer |
| `JWT_SECRET` | JWT signing secret | (change in production!) |

## File Status Lifecycle

```
PENDING → STORED_ONNAS (success)
PENDING → RETRYING → STORED_ON_NAS (after retry)
PENDING → NAS_UNAVAILABLE → RETRYING → ... (infinite retries)
```

| Status | Description |
|--------|-------------|
| `PENDING` | File buffered, awaiting first transfer attempt |
| `STORED_ON_NAS` | Successfully stored on NAS with verified checksum |
| `RETRYING` | Transfer failed, will retry with backoff |
| `NAS_UNAVAILABLE` | NAS unreachable, will retry when available |
| `FAILED` | Critical error (e.g., NAS disk full) |

## Build for Production

```bash
mvn clean package -DskipTests
java -jar target/homevault-0.0.1-SNAPSHOT.jar --spring.profiles.active=internet
```

## Docker Deployment

```dockerfile
FROM eclipse-temurin:17-jre-alpine
COPY target/homevault-*.jar /app.jar
ENTRYPOINT ["java", "-jar", "/app.jar"]
```

## Architecture

```
┌─────────────┐     POST /upload      ┌──────────────┐
│   Client    │ ──────────────────────>│  Controller  │
└─────────────┘                        └──────┬───────┘
                                              │
                                       BufferStorage
                                              │
                                       ┌──────▼───────┐
                                       │  H2 / PostgreSQL │
                                       └──────┬───────┘
                                              │
                                     AsyncTransfer
                                              │
                                       ┌──────▼───────┐
                                       │  NAS (SMB)   │
                                       └──────────────┘
```

## License

MIT
