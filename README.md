# Bazas, el anotador

Anotador web para jugar a las bazas (también conocido como la podrida o la pocha) con amigos. Está pensado para usarse desde un celular en la mesa: guarda la partida sola y funciona sin señal después de la primera visita.

## Reglas que maneja

- De 3 a 8 jugadores, mazo de 40, 48 o 52 cartas.
- Las cartas por ronda suben y bajan, bajan y suben, solo suben o solo bajan.
- El que reparte pide último y, si la opción está activada, no puede hacer que los pedidos sumen justo.

| Puntaje | Si acertás | Si fallás |
| --- | --- | --- |
| Al cuadrado (el que viene puesto) | 10 + las pedidas al cuadrado | −10 siempre |
| Clásico | 10 + 5 por baza | −5 por cada baza de diferencia |
| Podrida | 10 + 2 por baza | −3 por cada baza de diferencia |
| Sin castigo | 10 + 1 por baza | 1 por baza hecha |
| A medida | lo que elijas | lo que elijas |

Fuentes: [Juego de las Bazas](https://mena.com.mx/gonzalo/juegos/bazas/index.html), [Ludoteka](https://www.ludoteka.com/clasika/pocha.html), [Yoanoto](https://yoanoto.app/podrida), [Pagat](https://www.pagat.com/exact/ohhell.html).

## Desarrollo

HTML, CSS y JavaScript sin dependencias ni compilación.

```sh
npm start   # http://localhost:3000
npm test
```

El sitio es la carpeta `public/`. La tipografía es Gabarito (licencia OFL).
