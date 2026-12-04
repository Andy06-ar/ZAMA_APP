# Diagrama UML — Modelo Entidad Relación (SPA)

Documento de diseño del esquema de base de datos definido en `database.sql`.

## Diagrama ER (UML)

```mermaid
erDiagram
    Usuarios ||--o{ Cita : "atiende"
    Cliente ||--o{ Cita : "agenda"
    Cita ||--o{ Cita_Area : "incluye"
    Area ||--o{ Cita_Area : "asignada_en"
    Cita ||--o{ Cita_Servicio : "incluye"
    Producto ||--o{ Cita_Servicio : "prestado_en"
    Categoria ||--o{ Producto : "clasifica"

    Categoria {
        INT id_Categoria PK
        VARCHAR nombre UK
        VARCHAR descripcion
    }

    Usuarios {
        INT id_Usuarios PK
        VARCHAR nombre
        VARCHAR correo UK
        VARCHAR pass
        VARCHAR num
        VARCHAR puesto
        VARCHAR especialidad
        VARCHAR horario
        TINYINT activo
        ENUM rol
    }

    Producto {
        INT id_Producto PK
        VARCHAR nombre
        DECIMAL precio
        INT id_Categoria FK
        INT duracion
        TEXT descripcion
        TINYINT activo
    }

    Cliente {
        INT id_cliente PK
        VARCHAR nombre
        VARCHAR numero
        VARCHAR email
        DATE cumpleanos
        TEXT notas
    }

    Area {
        INT id_Area PK
        VARCHAR nombre UK
    }

    Cita {
        INT id_Cita PK
        TIME horarios
        DATE fecha
        INT id_cliente FK
        VARCHAR numero_cliente
        INT id_usuarios FK
        ENUM tipo_pago
        ENUM estatus
        TEXT notas
    }

    Cita_Area {
        INT id_Cita PK_FK
        INT id_Area PK_FK
    }

    Cita_Servicio {
        INT id_Cita PK_FK
        INT id_Producto PK_FK
        INT cantidad
    }
```

## Diagrama de clases (vista UML)

```mermaid
classDiagram
    direction TB

    class Usuarios {
        +INT id_Usuarios
        +VARCHAR nombre
        +VARCHAR correo
        +VARCHAR pass
        +VARCHAR num
        +VARCHAR puesto
        +VARCHAR especialidad
        +VARCHAR horario
        +TINYINT activo
        +ENUM rol
    }

    class Producto {
        +INT id_Producto
        +VARCHAR nombre
        +DECIMAL precio
        +INT id_Categoria
        +INT duracion
        +TEXT descripcion
        +TINYINT activo
    }

    class Categoria {
        +INT id_Categoria
        +VARCHAR nombre
        +VARCHAR descripcion
    }

    class Cliente {
        +INT id_cliente
        +VARCHAR nombre
        +VARCHAR numero
        +VARCHAR email
        +DATE cumpleanos
        +TEXT notas
    }

    class Area {
        +INT id_Area
        +VARCHAR nombre
    }

    class Cita {
        +INT id_Cita
        +TIME horarios
        +DATE fecha
        +INT id_cliente
        +VARCHAR numero_cliente
        +INT id_usuarios
        +ENUM tipo_pago
        +ENUM estatus
        +TEXT notas
    }

    class Cita_Area {
        +INT id_Cita
        +INT id_Area
    }

    class Cita_Servicio {
        +INT id_Cita
        +INT id_Producto
        +INT cantidad
    }

    Usuarios "1" --> "0..*" Cita : atiende
    Cliente "1" --> "0..*" Cita : agenda
    Cita "1" --> "0..*" Cita_Area : tiene
    Area "1" --> "0..*" Cita_Area : pertenece
    Cita "1" --> "0..*" Cita_Servicio : tiene
    Producto "1" --> "0..*" Cita_Servicio : forma_parte
    Categoria "1" --> "0..*" Producto : clasifica
```

## Cardinalidades

| Relación | Tipo | Descripción |
|----------|------|-------------|
| Cliente → Cita | 1 : N | Un cliente puede tener muchas citas; cada cita pertenece a un cliente. |
| Usuarios → Cita | 1 : N | Un usuario atiende muchas citas; cada cita la atiende un usuario. |
| Cita ↔ Area | N : M | Una cita puede tener varias áreas; una área puede usarse en varias citas. (`Cita_Area`) |
| Cita ↔ Producto | N : M | Una cita puede incluir varios servicios/productos. (`Cita_Servicio`) |

## Notas de diseño

- **Areas** y **servicios** se modelan con tablas puente (`Cita_Area`, `Cita_Servicio`) para permitir uno o varios valores por cita.
- `Producto` actúa como catálogo de servicios facturables.
- `tipo_pago`: `efectivo` | `tarjeta` | `transferencia` | `otro`
- `estatus`: `pendiente` | `confirmada` | `en_proceso` | `completada` | `cancelada`

