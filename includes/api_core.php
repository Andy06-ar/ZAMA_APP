<?php
declare(strict_types=1);

/**
 * Núcleo de la API REST que consume ZAMA_APP.
 * Respuestas JSON, errores tipados y validación de entrada.
 */

final class ApiException extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 400, public readonly array $fields = [])
    {
        parent::__construct($message);
    }
}

function api_json(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    if ($status !== 204) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    }
    exit;
}

/** Cuerpo JSON de la petición como arreglo asociativo */
function api_body(): array
{
    $ct = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($ct, 'application/json') !== 0) {
        throw new ApiException('El Content-Type debe ser application/json.', 415);
    }
    $raw = file_get_contents('php://input');
    $data = json_decode($raw === false ? '' : $raw, true);
    if (!is_array($data) || array_is_list($data)) {
        throw new ApiException('El cuerpo debe ser un objeto JSON válido.', 400);
    }
    return $data;
}

/** ¿El error de PDO es por clave duplicada? */
function is_duplicate(PDOException $e): bool
{
    return $e->getCode() === '23000' && ((int) ($e->errorInfo[1] ?? 0)) === 1062;
}

/** ¿El error de PDO es por una clave foránea (registro en uso)? */
function is_fk_violation(PDOException $e): bool
{
    return $e->getCode() === '23000' && in_array((int) ($e->errorInfo[1] ?? 0), [1451, 1452], true);
}

/**
 * Validador de entrada. Acumula errores por campo y los lanza juntos con done().
 */
final class Input
{
    private array $errors = [];

    public function __construct(private array $b) {}

    public function has(string $k): bool
    {
        return array_key_exists($k, $this->b);
    }

    public function fail(string $k, string $msg): void
    {
        $this->errors[$k] ??= $msg;
    }

    public function done(): void
    {
        if ($this->errors) {
            throw new ApiException((string) reset($this->errors), 422, $this->errors);
        }
    }

    public function str(string $k, string $label, int $max, bool $required = false): ?string
    {
        $v = $this->b[$k] ?? null;
        if ($v !== null && !is_scalar($v)) {
            $this->fail($k, "$label no es válido.");
            return null;
        }
        $v = $v === null ? '' : trim((string) $v);
        if ($v === '') {
            if ($required) {
                $this->fail($k, "$label es obligatorio.");
            }
            return null;
        }
        if (mb_strlen($v) > $max) {
            $this->fail($k, "$label no puede pasar de $max caracteres.");
            return null;
        }
        return $v;
    }

    public function email(string $k, string $label, bool $required = false): ?string
    {
        $v = $this->str($k, $label, 150, $required);
        if ($v === null) {
            return null;
        }
        if (!filter_var($v, FILTER_VALIDATE_EMAIL)) {
            $this->fail($k, "$label no es un correo válido.");
            return null;
        }
        return mb_strtolower($v);
    }

    public function phone(string $k, string $label, bool $required = false): ?string
    {
        $v = $this->str($k, $label, 20, $required);
        if ($v !== null && !preg_match('/^[0-9+\-\s()]{7,20}$/', $v)) {
            $this->fail($k, "$label no es válido (7 a 20 dígitos).");
            return null;
        }
        return $v;
    }

    public function date(string $k, string $label, bool $required = false): ?string
    {
        $v = $this->str($k, $label, 10, $required);
        if ($v === null) {
            return null;
        }
        $d = DateTime::createFromFormat('!Y-m-d', $v);
        if (!$d || $d->format('Y-m-d') !== $v) {
            $this->fail($k, "$label no es una fecha válida (AAAA-MM-DD).");
            return null;
        }
        return $v;
    }

    public function time(string $k, string $label, bool $required = false): ?string
    {
        $v = $this->str($k, $label, 8, $required);
        if ($v === null) {
            return null;
        }
        if (!preg_match('/^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/', $v)) {
            $this->fail($k, "$label no es una hora válida (HH:MM).");
            return null;
        }
        return substr($v, 0, 5);
    }

    public function int(string $k, string $label, int $min, int $max, bool $required = true): ?int
    {
        $v = $this->b[$k] ?? null;
        if ($v === null || $v === '') {
            if ($required) {
                $this->fail($k, "$label es obligatorio.");
            }
            return null;
        }
        $n = filter_var($v, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
        if ($n === false) {
            $this->fail($k, "$label debe ser un entero entre $min y $max.");
            return null;
        }
        return $n;
    }

    public function num(string $k, string $label, float $min, float $max, bool $required = true): ?float
    {
        $v = $this->b[$k] ?? null;
        if ($v === null || $v === '') {
            if ($required) {
                $this->fail($k, "$label es obligatorio.");
            }
            return null;
        }
        if (!is_numeric($v) || (float) $v < $min || (float) $v > $max) {
            $this->fail($k, "$label debe ser un número entre $min y $max.");
            return null;
        }
        return round((float) $v, 2);
    }

    public function bool(string $k, bool $default = true): bool
    {
        if (!$this->has($k) || $this->b[$k] === null) {
            return $default;
        }
        $v = filter_var($this->b[$k], FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if ($v === null) {
            $this->fail($k, "$k debe ser verdadero o falso.");
            return $default;
        }
        return $v;
    }

    public function enum(string $k, string $label, array $allowed, ?string $default = null): ?string
    {
        $v = $this->str($k, $label, 40, $default === null);
        if ($v === null) {
            return $default;
        }
        if (!in_array($v, $allowed, true)) {
            $this->fail($k, "$label debe ser uno de: " . implode(', ', $allowed) . '.');
            return $default;
        }
        return $v;
    }
}
