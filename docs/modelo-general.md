# Modelo general

Base de datos MongoDB con cinco colecciones (`usuarios`, `huertas`, `actividades`, `eventos`, `temas`). Las respuestas de un tema se guardan **dentro** del propio tema (subdocumentos).

## Diagrama entidad-relación

```mermaid
erDiagram
    USUARIO ||--o{ HUERTA : "crea"
    USUARIO ||--o{ ACTIVIDAD : "registra"
    USUARIO }o--o{ ACTIVIDAD : "asiste"
    USUARIO ||--o{ EVENTO : "crea"
    HUERTA ||--o{ EVENTO : "tiene"
    USUARIO ||--o{ TEMA : "inicia"
    HUERTA ||--o{ TEMA : "se discute en"
    TEMA ||--o{ RESPUESTA : "contiene"
    USUARIO ||--o{ RESPUESTA : "escribe"

    USUARIO {
        ObjectId _id
        string nombre
        string email
        string password
        string rol
    }
    HUERTA {
        ObjectId _id
        string nombre
        string localidad
        string tipos
        string estado
        number integrantes
    }
    ACTIVIDAD {
        ObjectId _id
        string tipo
        date fecha
        string descripcion
        string huerta
    }
    EVENTO {
        ObjectId _id
        string tipo
        string cultivo
        date fecha
        string lote
    }
    TEMA {
        ObjectId _id
        string titulo
        string mensaje
    }
    RESPUESTA {
        ObjectId _id
        string texto
    }
```

## Entidades

### Usuario (`usuarios`)

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | texto | obligatorio |
| `email` | texto | obligatorio, único, en minúsculas |
| `password` | texto | obligatorio, mínimo 8 caracteres, se guarda como hash (bcrypt) y no se devuelve en las consultas |
| `rol` | texto | `vecino` (por defecto), `coordinador` u `organizador` |

### Huerta (`huertas`)

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | texto | obligatorio, único |
| `localidad` | texto | obligatorio |
| `tipos` | lista de textos | tipos de cultivo |
| `estado` | texto | `Activa` (por defecto) o `En revisión` |
| `integrantes` | número | mínimo 0, por defecto 1 |
| `creadoPor` | referencia a Usuario | obligatorio |

### Actividad (`actividades`) — recurso principal

| Campo | Tipo | Reglas |
|---|---|---|
| `tipo` | texto | `Riego`, `Siembra`, `Cosecha`, `Compostaje` o `Mantenimiento` |
| `fecha` | fecha | por defecto, el momento actual |
| `descripcion` | texto | obligatoria, máximo 500 caracteres |
| `huerta` | texto | nombre de la huerta (texto libre, no es referencia) |
| `creadoPor` | referencia a Usuario | obligatorio |
| `asistentes` | lista de referencias a Usuario | quienes confirmaron asistencia |

### Evento (`eventos`)

| Campo | Tipo | Reglas |
|---|---|---|
| `tipo` | texto | `Siembra` o `Cosecha` |
| `cultivo` | texto | obligatorio, máximo 60 caracteres |
| `fecha` | fecha | obligatoria |
| `lote` | texto | `Lote A`, `Lote B` o `Lote C` |
| `huerta` | referencia a Huerta | obligatoria |
| `creadoPor` | referencia a Usuario | obligatorio |

### Tema (`temas`) y Respuesta (subdocumento)

| Campo | Tipo | Reglas |
|---|---|---|
| `titulo` | texto | obligatorio, máximo 120 caracteres |
| `mensaje` | texto | obligatorio, máximo 2000 caracteres |
| `huerta` | referencia a Huerta | obligatoria |
| `autor` | referencia a Usuario | obligatorio |
| `respuestas` | lista de respuestas | cada una con `autor` (referencia a Usuario) y `texto` (obligatorio, máximo 1000) |
