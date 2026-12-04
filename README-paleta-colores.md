# Paleta de colores — ZAMÁ Massage & Spa

Documentación de la paleta de la landing: códigos, usos, dónde aplicarla y cómo usarla en HTML/CSS.

**Fuente de verdad:** variables CSS en `:root` de [`css/styles.css`](../css/styles.css) (líneas 7–18).  
**Concepto visual:** "lujo sereno" — fondo oscuro cálido + acentos dorados (amanecer) + texto marfil.

---

## 1. Vista rápida

| Token CSS | HEX | RGB | Rol |
|-----------|-----|-----|-----|
| `--negro` | `#0A0A0A` | 10, 10, 10 | Fondo principal, texto sobre dorado |
| `--negro-suave` | `#121110` | 18, 17, 16 | Superficies elevadas (cards, header, footer) |
| `--dorado` | `#D4AF37` | 212, 175, 55 | Acento principal, iconos, precios, hover de enlaces |
| `--dorado-claro` | `#F0D78C` | 240, 215, 140 | Acento brillante, enlaces, foco, botón outline |
| `--dorado-bronce` | `#A67C37` | 166, 124, 55 | Sombra del degradado dorado |
| `--marfil` | `#F5EFE0` | 245, 239, 224 | Texto principal y títulos de tarjetas |
| `--gris-calido` | `#C4BBA5` | 196, 187, 165 | Texto secundario, descripciones, eyebrows |

### Tokens derivados

| Token CSS | Valor | Uso |
|-----------|-------|-----|
| `--gold-grad` | `linear-gradient(135deg, #A67C37 0%, #F0D78C 48%, #D4AF37 100%)` | Títulos con degradado, botón principal, badge, marcadores |
| `--glow` | `radial-gradient(ellipse at center, rgba(212,175,55,.18) 0%, rgba(212,175,55,.06) 40%, transparent 70%)` | Resplandor de fondo (hero, CTA, body) |

### Transparencias del dorado (uso frecuente)

| Valor | Uso típico |
|-------|------------|
| `rgba(212, 175, 55, 0.12)` | Bordes sutiles (header, tarjetas, footer) |
| `rgba(212, 175, 55, 0.35–0.45)` | Bordes de botón outline, marcos, inputs |
| `rgba(212, 175, 55, 0.55)` | Líneas divisoras, borde de tarjeta destacada |
| `rgba(18, 17, 16, 0.45–0.88)` | Fondos translúcidos de tarjetas y header |

### Colores de estado (formulario)

| Uso | HEX |
|-----|-----|
| Texto de error (`.form__error`) | `#E8B4A0` |
| Borde de campo inválido (`.is-invalid`) | `#C47A62` |

> Tonos terracota suaves, para no romper la estética dorada/oscura.

---

## 2. Muestras visuales

```text
██ #0A0A0A  negro          fondo base
██ #121110  negro suave    superficies
██ #A67C37  dorado bronce  sombra del degradado
██ #D4AF37  dorado         acento principal
██ #F0D78C  dorado claro   acento brillante
██ #F5EFE0  marfil         texto principal
██ #C4BBA5  gris cálido    texto secundario
```

---

## 3. Dónde aplicar cada color

### Fondos
| Color | Aplicar en |
|-------|-----------|
| `--negro` | `body`, fondo de lightbox/modales, texto sobre botones dorados |
| `--negro-suave` | Cards (`service-card`, `package-card`), header al hacer scroll, footer, inputs, `section--testimonios` |
| `--glow` | Hero, CTA y capa decorativa del `body` |

### Texto
| Color | Aplicar en |
|-------|-----------|
| `--marfil` | Texto base (`body`), `.lead`, títulos de tarjeta, valores, enlaces de nav activos |
| `--gris-calido` | `.eyebrow`, `.section__intro`, párrafos de tarjetas, enlaces de nav, notas de formulario |
| `--dorado` | Iconos, precios, números/marcadores, hover de enlaces |
| `--dorado-claro` | Botón outline, enlaces, `:focus-visible`, fallback de texto degradado |

### Acentos y bordes
| Color | Aplicar en |
|-------|-----------|
| `--gold-grad` | `.text-gradient`, `.btn--fill`, badge "Más elegido", barras decorativas |
| `rgba(212,175,55,.x)` | Bordes, divisores, líneas de timeline, sombras luminosas |
| `--dorado-bronce` | Solo como extremo del degradado (no como texto sobre fondo oscuro pequeño) |

---

## 4. Proporción de uso recomendada

| Proporción | Colores | Función |
|-----------:|---------|---------|
| ~60 % | `--negro` / `--negro-suave` | Base oscura y calma |
| ~25 % | `--marfil` / `--gris-calido` | Lectura y jerarquía |
| ~15 % | `--dorado*` / `--gold-grad` | Acentos, CTAs, marca |

Regla: **el dorado es acento, no fondo**. Evitar grandes bloques dorados fuera de botones, badges y detalles.

---

## 5. Accesibilidad (contraste WCAG)

Contraste calculado sobre fondo `#0A0A0A` / `#121110`:

| Texto | Sobre negro | Sobre negro suave | Nivel |
|-------|------------:|------------------:|-------|
| `--marfil` | 17.26 : 1 | 16.44 : 1 | AAA |
| `--gris-calido` | 10.37 : 1 | 9.88 : 1 | AAA |
| `--dorado` | 9.42 : 1 | 8.97 : 1 | AAA |
| `--dorado-claro` | 13.96 : 1 | 13.30 : 1 | AAA |
| `--dorado-bronce` | 5.24 : 1 | 4.99 : 1 | AA (texto normal ≈ límite) |
| `#E8B4A0` (error) | 10.81 : 1 | 10.30 : 1 | AAA |

Texto `--negro` sobre fondos dorados: sobre `--dorado` 9.42 : 1, sobre `--dorado-bronce` 5.24 : 1, sobre `--dorado-claro` 13.96 : 1.

**Recomendación:** no usar `--dorado-bronce` como color de texto pequeño; reservarlo para el degradado.

---

## 6. Cómo aplicar los estilos en HTML

### 6.1 Cargar la hoja de estilos

Las variables solo existen si se carga `styles.css` (en el `<head>`):

```html
<link rel="stylesheet" href="css/styles.css">
```

Metadatos de color del navegador (ya presentes en `index.html`):

```html
<meta name="theme-color" content="#0A0A0A">
<meta name="color-scheme" content="dark">
```

### 6.2 Usar las variables en CSS propio

```css
.mi-componente {
  background: var(--negro-suave);
  color: var(--marfil);
  border: 1px solid rgba(212, 175, 55, 0.35);
}

.mi-componente__precio {
  color: var(--dorado);
}

.mi-componente__nota {
  color: var(--gris-calido);
}
```

### 6.3 Clases utilitarias ya disponibles

| Clase | Efecto de color |
|-------|-----------------|
| `.text-gradient` | Texto con degradado dorado (`--gold-grad`) |
| `.eyebrow` | Texto gris cálido, mayúsculas, espaciado amplio |
| `.lead` | Texto marfil de mayor tamaño |
| `.btn.btn--fill` | Fondo degradado dorado + texto negro |
| `.btn.btn--outline` | Transparente, borde dorado, texto dorado claro |
| `.divider` | Línea con degradado dorado translúcido |

### 6.4 Ejemplos HTML

**Título de sección con degradado**

```html
<header class="section__header">
  <p class="eyebrow">Tratamientos</p>
  <h2 class="section__title text-gradient">Servicios</h2>
  <p class="section__intro">Rituales pensados para renovar tu energía.</p>
</header>
```

**Botones**

```html
<a class="btn btn--fill" href="#contacto">Reservar cita</a>
<a class="btn btn--outline" href="#servicios">Ver servicios</a>
```

**Tarjeta de servicio**

```html
<article class="service-card">
  <h3 class="service-card__title">Masaje relajante</h3>
  <p class="service-card__text">Movimientos suaves que liberan tensión.</p>
  <p class="service-card__price">Desde $000</p>
</article>
```

**Paquete destacado**

```html
<article class="package-card package-card--featured">
  <p class="package-card__badge">Más elegido</p>
  <h3 class="package-card__name">Solsticio</h3>
  <p class="package-card__price text-gradient">$000</p>
  <a class="btn btn--fill btn--sm" href="#contacto">Reservar</a>
</article>
```

**Campo de formulario con error**

```html
<div class="form__field is-invalid">
  <label for="nombre">Nombre</label>
  <input type="text" id="nombre" name="nombre">
  <span class="form__error">Escribe tu nombre.</span>
</div>
```

**Color puntual en línea (solo si es indispensable)**

```html
<span style="color: var(--dorado);">Destacado</span>
```

> Preferir clases CSS sobre `style=""` para mantener consistencia.

### 6.5 Crear un componente nuevo con la paleta

```html
<section class="section">
  <div class="container">
    <article class="mi-aviso">
      <h3 class="mi-aviso__titulo">Promoción</h3>
      <p class="mi-aviso__texto">Texto de apoyo en gris cálido.</p>
      <a class="btn btn--fill" href="#contacto">Reservar</a>
    </article>
  </div>
</section>
```

```css
.mi-aviso {
  padding: var(--space-4);
  background: rgba(18, 17, 16, 0.55);
  border: 1px solid rgba(212, 175, 55, 0.18);
}
.mi-aviso__titulo { color: var(--marfil); }
.mi-aviso__texto  { color: var(--gris-calido); }
```

---

## 7. Buenas prácticas

- Usar siempre `var(--token)` en lugar de repetir HEX.
- Si cambia un color de marca, editarlo **solo** en `:root`.
- Texto largo: `--marfil` o `--gris-calido`; nunca dorado en párrafos extensos.
- CTAs primarios: `.btn--fill`; secundarios: `.btn--outline`.
- Mantener un solo foco visual dorado por bloque.
- No usar blanco puro (`#FFF`) ni negro puro fuera de `--negro`; el marfil cálido es parte de la identidad.

---

## 8. Referencia rápida para copiar

```css
:root {
  --negro: #0a0a0a;
  --negro-suave: #121110;
  --dorado: #d4af37;
  --dorado-claro: #f0d78c;
  --dorado-bronce: #a67c37;
  --marfil: #f5efe0;
  --gris-calido: #c4bba5;
  --gold-grad: linear-gradient(135deg, var(--dorado-bronce) 0%, var(--dorado-claro) 48%, var(--dorado) 100%);
  --glow: radial-gradient(ellipse at center, rgba(212, 175, 55, 0.18) 0%, rgba(212, 175, 55, 0.06) 40%, transparent 70%);
}
```
