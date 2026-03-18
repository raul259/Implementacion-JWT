# Explicación del Código — Autenticación JWT en Next.js

Este documento explica, de manera sencilla y sin tecnicismos innecesarios, cómo funciona
cada parte de esta aplicación. La idea es que puedas leerlo de arriba a abajo y entender
exactamente qué hace el código, por qué lo hace así y qué pasaría si lo hiciéramos de
otra manera.

---

## La idea general: ¿qué estamos construyendo?

Una aplicación con dos pantallas: una de **login** y una de **panel privado** (dashboard).
El reto está en que HTTP, el protocolo que usan los navegadores para hablar con los
servidores, no tiene memoria. Cada vez que el navegador hace una petición, el servidor
la recibe como si fuera la primera vez que ve a ese usuario. No sabe quién eres.

Para solucionar eso usamos **JWT (JSON Web Token)**: una especie de tarjeta de
identificación digital que el servidor te entrega cuando inicias sesión y que tú llevas
contigo en cada petición siguiente para demostrar quién eres.

---

## Estructura de archivos

```
new-project/
├── app/
│   ├── login/page.tsx          → Pantalla de inicio de sesión
│   ├── dashboard/page.tsx      → Panel privado (solo para usuarios autenticados)
│   ├── api/
│   │   ├── login/route.ts      → El servidor que valida credenciales y emite el token
│   │   └── logout/route.ts     → El servidor que elimina la sesión
│   └── page.tsx                → Redirige automáticamente a /login
├── components/
│   └── login-form.tsx          → El formulario visual de login
├── lib/
│   └── auth.ts                 → El "cerebro" de la autenticación
└── middleware.ts               → El guardián que protege las rutas privadas
```

---

## 1. El cerebro de la autenticación — `lib/auth.ts`

Este archivo es el corazón de todo el sistema. Aquí viven tres funciones que se usan
desde el resto de la aplicación.

### La clave secreta y el usuario de prueba

```typescript
const JWT_SECRET = process.env.JWT_SECRET || "jwt-secret-tomates-2024";
const JWT_EXPIRES_IN = "1h";

const VALID_USER = {
  email: "admin@tomates.com",
  password: "1234",
  name: "Admin",
  role: "Administrador",
};
```

`JWT_SECRET` es la clave con la que el servidor firma los tokens. Piénsalo como el sello
de lacre de una carta oficial: si alguien intenta falsificar la carta y cambiar su
contenido, el sello ya no encajará. En producción esta clave se guarda en una variable
de entorno (no en el código), para que nadie que lea el repositorio pueda conocerla.

`JWT_EXPIRES_IN = "1h"` significa que el token caduca a la hora de haberse generado.
Esto es importante: si alguien roba el token, al menos dejará de funcionar en
máximo 60 minutos.

El `VALID_USER` es simplemente el usuario de prueba hardcodeado para esta práctica.
En una aplicación real, las credenciales vendrían de una base de datos.

---

### Función 1: `validateCredentials`

```typescript
export function validateCredentials(email, password) {
  if (email === VALID_USER.email && password === VALID_USER.password) {
    return { email: VALID_USER.email, name: VALID_USER.name, role: VALID_USER.role };
  }
  return null;
}
```

Esta función hace una cosa muy simple: compara el email y la contraseña que llegan del
formulario con los del usuario registrado. Si coinciden, devuelve los datos públicos del
usuario (email, nombre y rol). Si no coinciden, devuelve `null`.

Fíjate en que **nunca devuelve la contraseña**. Solo devuelve lo que el token necesita
saber. La contraseña no debe salir de este punto bajo ningún concepto.

---

### Función 2: `signToken`

```typescript
export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}
```

Aquí es donde se fabrica el token. La librería `jsonwebtoken` toma tres cosas:
- **El payload**: los datos que queremos guardar dentro del token (email, nombre, rol).
- **El secreto**: la clave con la que firma el token.
- **Las opciones**: en este caso, que expire en 1 hora.

El resultado es una cadena de texto larga dividida en tres partes separadas por puntos,
que tiene esta pinta:

```
eyJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6ImFkbWluQHRvbWF0ZXMuY29tIn0.xKj8...
 [CABECERA]              [DATOS DEL USUARIO]                    [FIRMA]
```

La cabecera dice qué algoritmo se usó. Los datos son legibles por cualquiera (no están
cifrados, solo codificados en base64). La firma es lo que garantiza que nadie ha
manipulado el contenido.

---

### Función 3: `verifyToken`

```typescript
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}
```

Esta función hace el proceso inverso: recibe un token, comprueba que la firma es válida
y que no ha caducado. Si todo está bien, devuelve los datos que había dentro. Si el
token fue manipulado, ha caducado o es falso, devuelve `null`.

Es crucial usar `jwt.verify()` y no `jwt.decode()`. La diferencia es que `decode` solo
lee el contenido sin comprobar si la firma es válida, lo que permitiría a un atacante
modificar el token a su antojo y seguir entrando. `verify` comprueba todo.

---

## 2. El servidor de login — `app/api/login/route.ts`

Este archivo define lo que ocurre cuando el formulario envía las credenciales al servidor.

```typescript
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { email, password } = body;

  // Comprobación básica: ¿llegaron los dos campos?
  if (!email || !password) {
    return NextResponse.json({ error: "Email y contraseña son requeridos" }, { status: 400 });
  }

  // ¿Son las credenciales correctas?
  const user = validateCredentials(email, password);
  if (!user) {
    return NextResponse.json({ error: "Credenciales inválidas" }, { status: 401 });
  }

  // Todo correcto: fabricamos el token
  const token = signToken(user);

  // Preparamos la respuesta con el token en el cuerpo JSON
  const response = NextResponse.json({ token, user }, { status: 200 });

  // Y también lo guardamos en una cookie segura
  response.cookies.set("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60,
    path: "/",
  });

  return response;
}
```

El flujo paso a paso es:
1. El servidor lee el cuerpo de la petición (email y contraseña).
2. Comprueba que ambos campos llegaron.
3. Valida las credenciales con la función del archivo `auth.ts`.
4. Si son incorrectas, responde con error 401 (No autorizado).
5. Si son correctas, genera el token y lo envía de **dos formas**:
   - En el **cuerpo JSON** de la respuesta, para que el frontend pueda leerlo y
     guardarlo en localStorage.
   - En una **cookie HttpOnly**, que es la opción más segura porque JavaScript del
     navegador no puede acceder a ella, protegiéndola de ataques XSS.

La cookie tiene varios atributos de seguridad:
- `httpOnly: true` → JavaScript no puede leerla.
- `secure: true` (en producción) → Solo viaja por HTTPS.
- `sameSite: "lax"` → Protege contra ataques CSRF.
- `maxAge: 3600` → Caduca en 1 hora, igual que el token.

---

## 3. El servidor de logout — `app/api/logout/route.ts`

```typescript
export async function POST() {
  const response = NextResponse.json({ success: true }, { status: 200 });
  response.cookies.delete("token");
  return response;
}
```

Aquí hay algo importante de entender: **cerrar sesión con JWT no invalida el token en
el servidor**. El token sigue siendo criptográficamente válido hasta que caduca. Lo que
hacemos al cerrar sesión es simplemente eliminar el token del cliente (localStorage y
cookie) para que no pueda enviarlo en próximas peticiones.

Es la principal desventaja de JWT frente a las sesiones tradicionales: si alguien hubiera
robado el token antes de que el usuario cerrara sesión, ese token seguiría siendo válido
durante el tiempo de vida restante. La solución completa implicaría mantener una lista
negra de tokens invalidados en la base de datos, pero eso añade complejidad.

---

## 4. El guardián de rutas — `middleware.ts`

Este archivo es probablemente el más importante en cuanto a seguridad. Next.js lo ejecuta
automáticamente **antes** de que se cargue cualquier página, lo que lo convierte en la
primera línea de defensa.

```typescript
const PUBLIC_PATHS = ["/login", "/api/login"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Rutas públicas: dejar pasar sin comprobar nada
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // La raíz redirige siempre a login
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Para el dashboard: comprobar si hay token en la cookie
  if (pathname.startsWith("/dashboard")) {
    const token = req.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    const payload = verifyToken(token);
    if (!payload) {
      const response = NextResponse.redirect(new URL("/login", req.url));
      response.cookies.delete("token");
      return response;
    }
  }

  return NextResponse.next();
}
```

Lo que hace este guardián, paso a paso:

1. Si la ruta es `/login` o `/api/login`, deja pasar. Son rutas públicas.
2. Si alguien entra a la raíz (`/`), lo manda a `/login`.
3. Si alguien intenta entrar a `/dashboard`:
   - Busca la cookie `token` en la petición.
   - Si no hay cookie, redirige a `/login`.
   - Si hay cookie pero el token es inválido o ha caducado, borra la cookie corrupta
     y redirige a `/login`.
   - Solo si el token es válido, permite el acceso.

Esto ocurre **en el servidor**, antes de que el navegador reciba ningún byte de la página
privada. No hay forma de saltárselo manipulando JavaScript en el navegador.

> Nota técnica: Para que Next.js reconozca este archivo como middleware, debe llamarse
> exactamente `middleware.ts` y estar en la raíz del proyecto. Si se llamara de otra
> manera (como `proxy.ts`), Next.js lo ignoraría completamente y la protección no
> funcionaría.

---

## 5. El formulario de login — `components/login-form.tsx`

Este componente es lo que ve el usuario. Está construido con componentes de shadcn/ui
(Card, Input, Label, Button) y usa dos librerías para gestionar el formulario:

- **react-hook-form**: gestiona el estado del formulario (qué ha escrito el usuario,
  si se ha enviado, si hay errores...) de forma eficiente.
- **Zod**: define las reglas de validación del formulario.

```typescript
const loginSchema = z.object({
  email: z.string().email("Introduce un email válido"),
  password: z.string().min(1, "La contraseña es requerida"),
});
```

Este "esquema" le dice a Zod cómo deben ser los datos: el email tiene que tener formato
de email, y la contraseña no puede estar vacía. Si el usuario intenta enviar el formulario
con datos incorrectos, la validación falla antes de que se haga ninguna petición al
servidor, mostrando mensajes de error directamente bajo cada campo.

Cuando el formulario es válido y se envía, ocurre esto:

```typescript
const onSubmit = async (data) => {
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const json = await res.json();

  if (!res.ok) {
    setServerError(json.error || "Error al iniciar sesión");
    return;
  }

  localStorage.setItem("token", json.token);
  localStorage.setItem("user", JSON.stringify(json.user));
  router.push("/dashboard");
};
```

1. Envía las credenciales al endpoint `/api/login`.
2. Si el servidor responde con error, muestra el mensaje bajo el formulario.
3. Si el servidor responde con éxito, guarda el token y los datos del usuario en
   `localStorage` y redirige al dashboard.

---

## 6. El panel privado — `app/dashboard/page.tsx`

Esta página tiene dos capas de protección:

**Primera capa (servidor):** el middleware ya habrá bloqueado el acceso si no hay cookie
válida, antes de que la página cargue.

**Segunda capa (cliente):** cuando el componente React se monta en el navegador, comprueba
si hay token en `localStorage`. Si no lo hay, redirige a `/login`. Esto cubre el caso en
que el middleware no pudiera ejecutarse por algún motivo.

```typescript
useEffect(() => {
  const token = localStorage.getItem("token");
  const userData = localStorage.getItem("user");

  if (!token || !userData) {
    router.replace("/login");
    return;
  }

  const parsed = JSON.parse(userData);
  setUser(parsed);
}, [router]);
```

`useEffect` se ejecuta una vez cuando el componente se monta. Si no encuentra el token o
los datos de usuario en localStorage, manda al usuario a login sin mostrarle nada.

### El logout

```typescript
const handleLogout = async () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  await fetch("/api/logout", { method: "POST" });
  router.replace("/login");
};
```

Al pulsar "Cerrar sesión":
1. Se elimina el token de `localStorage`.
2. Se eliminan los datos de usuario de `localStorage`.
3. Se llama al endpoint `/api/logout` para que el servidor borre también la cookie.
4. Se redirige a `/login`.

Con ambos pasos (localStorage y cookie eliminados), el usuario ya no puede acceder al
dashboard: el middleware no encontrará cookie y el cliente no encontrará token en
localStorage.

---

## El flujo completo de principio a fin

```
Usuario abre /login
       │
       ▼
Rellena email y contraseña
       │
       ▼
react-hook-form + Zod validan el formulario en el cliente
       │
       ▼
fetch("/api/login") → POST con { email, password }
       │
       ▼
El servidor (route.ts) recibe la petición
       │
       ├─► Credenciales incorrectas → 401 → El formulario muestra error
       │
       └─► Credenciales correctas
              │
              ▼
         jwt.sign() genera el token
              │
              ▼
         El servidor responde con:
           - Token en el cuerpo JSON
           - Token en cookie HttpOnly
              │
              ▼
         El cliente guarda en localStorage y redirige a /dashboard
              │
              ▼
         middleware.ts intercepta la petición a /dashboard
              │
              ├─► Sin cookie → redirige a /login
              │
              └─► Cookie válida → permite el acceso
                       │
                       ▼
                  dashboard/page.tsx carga
                       │
                       ▼
                  useEffect comprueba localStorage
                       │
                       └─► Todo OK → muestra el panel
```

---

## Resumen de decisiones de seguridad

| Decisión | Por qué se tomó así |
|---|---|
| Token en cookie HttpOnly | JavaScript no puede leerla, protege contra XSS |
| Token también en localStorage | El dashboard lo usa para mostrar datos sin hacer otra petición |
| `jwt.verify()` en lugar de `jwt.decode()` | Verify comprueba la firma; decode solo lee el contenido sin validarlo |
| Middleware en el servidor | Protege la ruta antes de que el navegador reciba ningún contenido |
| Token expira en 1 hora | Limita el daño en caso de robo del token |
| `sameSite: "lax"` en la cookie | Protege contra ataques CSRF |
| Secreto en variable de entorno | No queda expuesto en el código fuente del repositorio |

---

## Una última reflexión sobre JWT

JWT es una solución elegante para aplicaciones distribuidas, pero tiene una desventaja
que hay que conocer: **no existe un "cerrar sesión real" en el servidor**.

Cuando un usuario cierra sesión, borramos el token del cliente. Pero el token en sí
mismo sigue siendo válido criptográficamente hasta que caduca. Si alguien hubiera robado
ese token antes del logout, podría seguir usándolo durante el tiempo restante de su vida.

La solución profesional es mantener una lista negra de tokens invalidados en la base de
datos, o usar tokens de corta duración (15 minutos) combinados con refresh tokens. En
esta práctica usamos 1 hora, que es un equilibrio razonable para un entorno de desarrollo.
