"""Banco original de Matemáticas generado con aritmética racional exacta."""

from collections.abc import Callable
from fractions import Fraction
from typing import NamedTuple


Question = dict[str, object]
Number = int | Fraction
Builder = Callable[[int], tuple[Question, Question, Question]]


class Lesson(NamedTuple):
    id: str
    title: str
    objective: str
    explanation: str
    example: str
    questions: Builder


def _display(value: Number, unit: str) -> str:
    number = Fraction(value)
    if number.denominator == 1:
        result = f"{number.numerator:,}".replace(",", ".") if unit == "COP" else str(number.numerator)
    else:
        result = f"{number.numerator}/{number.denominator}"
    return f"{result} {unit}" if unit else result


def _choice(
    family: str, prompt: str, answer: str, wrong: tuple[str, ...], explanation: str,
) -> Question:
    options = list(dict.fromkeys((answer, *wrong)))[:4]
    if len(options) != 4:
        raise ValueError(f"Faltan distractores diferentes en {family}: {options}")
    return {
        "family": family,
        "prompt": prompt,
        "options": options,
        "answerIndex": 0,
        "explanation": explanation,
    }


def _number(
    family: str, prompt: str, answer: Number, wrong: tuple[Number, ...], explanation: str,
    unit: str = "",
) -> Question:
    return _choice(
        family, prompt, _display(answer, unit),
        tuple(_display(value, unit) for value in wrong), explanation,
    )


def _fractions(i: int) -> tuple[Question, Question, Question]:
    a, b = [(2, 3), (3, 5), (4, 7)][i]
    k = i + 3
    project = ["la huerta escolar", "la restauración de un mural", "un vivero comunitario"][i]
    return (
        _number(
            "numerador-equivalente",
            f"En el registro de {project}, {a}/{b} del trabajo ya se hizo. La planilla nueva divide el trabajo en {b * k} partes iguales. ¿Cuántas partes deben marcarse?",
            a * k, (a, b * k, a + k, a * (k + 1)),
            f"Cada parte anterior se escribe como {k} partes nuevas. Por eso las {a} partes hechas se convierten en {a} × {k} = {a * k}.",
        ),
        _number(
            "denominador-equivalente",
            f"Para explicar el avance de {project}, el equipo compara {a}/{b} con una fracción de numerador {a * k}. ¿Qué denominador mantiene la misma proporción?",
            b * k, (b, a * k, b + k, b * (k - 1), b * (k + 1)),
            f"El numerador se multiplicó por {k}. Hay que multiplicar también el denominador por {k} para conservar la proporción.",
        ),
        _choice(
            "simplificar",
            f"Una bitácora de {project} muestra {a * k} de {b * k} tareas terminadas. ¿Qué fracción irreducible representa ese avance?",
            f"{a}/{b}",
            (f"{b}/{a}", f"{a}/{b + 1}", f"{a + 1}/{b}", f"{a * k}/{b}"),
            f"Dividir ambos términos por {k} da {a}/{b}. Es irreducible porque {a} y {b} son coprimos.",
        ),
    )


def _ratios(i: int) -> tuple[Question, Question, Question]:
    a, d = 3 + i, 5 + i
    item = ["vasos azules", "libros de ciencia", "semillas de fríjol"][i]
    other = ["vasos verdes", "libros de historia", "semillas de maíz"][i]
    return (
        _choice(
            "comparar-mezclas",
            f"El lote A tiene {a} {item} por cada {d} {other}. El lote B tiene {a + 1} {item} por cada {d} {other}. ¿Cuál tiene mayor proporción del primer tipo?",
            "El lote B",
            ("El lote A", "Tienen la misma proporción", "Depende del tamaño de cada lote"),
            f"Para los mismos {d} elementos del segundo tipo, B agrega un elemento del primer tipo, lo que eleva su proporción.",
        ),
        _number(
            "parte-del-total",
            f"Una caja contiene únicamente {a} {item} y {d} {other}. ¿Qué fracción del total corresponde a {item}?",
            Fraction(a, a + d), (Fraction(a, d), Fraction(d, a + d), Fraction(d, a), Fraction(1, a + d)),
            f"El total reúne los dos tipos, {a} + {d} = {a + d}. El numerador cuenta solo los {a} elementos del primer tipo.",
        ),
        _number(
            "escalar-razon",
            f"Se quiere mantener una razón de {a} {item} por {d} {other}. Si se usan {3 * d} del segundo tipo, ¿cuántos del primero se necesitan?",
            3 * a, (a, a + 3, 3 * d, d + a, 2 * a),
            f"Se triplicó la cantidad del segundo tipo. Para preservar la razón, también se triplica la del primero, que queda en {3 * a}.",
        ),
    )


def _unit_rate(i: int) -> tuple[Question, Question, Question]:
    item = ["cuadernos", "carpetas", "paquetes de papel"][i]
    count, price = 4 + i, 1800 + 300 * i
    return (
        _number(
            "valor-por-unidad",
            f"Un grupo pagó {_display(count * price, 'COP')} por {count} {item} iguales. ¿Cuál fue el precio de cada unidad?",
            price, (count * price, price * 2, price + count, price - 300),
            f"El precio unitario es el costo total dividido entre las {count} unidades, lo que da {_display(price, 'COP')}.", "COP",
        ),
        _number(
            "costo-desde-tasa",
            f"Cada unidad de {item} cuesta {_display(price, 'COP')}. ¿Cuánto cuesta comprar {count + 2} sin recargos?",
            price * (count + 2), (price * count, price + count + 2, price * (count + 1), price * (count + 3)),
            f"Se multiplica el valor de una unidad por las {count + 2} unidades.", "COP",
        ),
        _number(
            "maximo-entero",
            f"Una delegación tiene {_display(price * (count + 1) + 700, 'COP')}. Venden {item} solo por unidad a {_display(price, 'COP')} cada uno. ¿Cuántas unidades completas puede comprar como máximo?",
            count + 1, (count, count + 2, count + 3, count - 1),
            f"El presupuesto alcanza para {count + 1} unidades y sobran 700 COP. El saldo es menor que el precio de otra unidad.",
        ),
    )


def _discounts(i: int) -> tuple[Question, Question, Question]:
    p, rate = [60000, 80000, 120000][i], [10, 20, 25][i]
    item = ["un tablero", "una lámpara", "un estante"][i]
    saving = p * rate // 100
    return (
        _number(
            "precio-final",
            f"{item.capitalize()} cuesta {_display(p, 'COP')} y tiene {rate} % de descuento. ¿Qué valor se paga?",
            p - saving, (saving, p, p + saving, p - 2 * saving),
            f"El descuento vale {_display(saving, 'COP')}. Al restarlo de {_display(p, 'COP')}, se obtienen {_display(p - saving, 'COP')}.", "COP",
        ),
        _number(
            "monto-del-descuento",
            f"En una jornada de promoción, {item} cuesta {_display(p, 'COP')} antes de aplicar {rate} % de descuento. ¿Cuánto se ahorra una persona al comprarlo?",
            saving, (p - saving, p + saving, saving // 2, saving + 1000),
            f"Para hallar el monto ahorrado se calcula {rate}/100 del precio inicial. Eso da {_display(saving, 'COP')}.", "COP",
        ),
        _number(
            "recuperar-precio",
            f"Después de aplicar {rate} % de descuento, {item} quedó en {_display(p - saving, 'COP')}. ¿Cuál era su precio antes del descuento?",
            p, (p - saving, p + saving, (p - saving) + ((p - saving) * rate // 100), p - saving // 2),
            f"El precio final equivale a {100 - rate} % del original. Dividir el final por ({100 - rate}/100) da {_display(p, 'COP')}.", "COP",
        ),
    )


def _increases(i: int) -> tuple[Question, Question, Question]:
    initial, percent = [80, 120, 200][i], [10, 25, 15][i]
    group = ["club de lectura", "grupo de ajedrez", "colectivo de música"][i]
    increase = initial * percent // 100
    final = initial + increase
    return (
        _number(
            "nuevo-total",
            f"El {group} inscribió a {initial} estudiantes el año pasado. Este año el total aumentó {percent} %. ¿Cuántas personas se inscribieron este año?",
            final, (increase, initial, initial - increase, final + increase),
            f"El aumento es {percent} % de {initial}, es decir, {increase}. Se suma al valor inicial para obtener {final}.",
        ),
        _number(
            "tasa-de-aumento",
            f"El {group} pasó de {initial} a {final} estudiantes. ¿Qué porcentaje representa el aumento respecto del total inicial?",
            percent, (Fraction(100 * increase, final), 2 * percent, 100 - percent, percent + 1),
            f"Se divide el aumento, {increase}, entre los {initial} estudiantes iniciales. Al multiplicar por 100 se obtiene {percent} %.", "%",
        ),
        _number(
            "base-previa",
            f"Después de crecer {percent} %, el {group} tiene {final} integrantes. ¿Cuántos tenía antes del crecimiento?",
            initial, (final, final + increase, final - 2 * increase, initial - 1),
            f"El total actual representa {100 + percent} % del inicial. Dividir {final} por ({100 + percent}/100) recupera {initial}.",
        ),
    )


def _table(i: int) -> tuple[Question, Question, Question]:
    service = ["biblioteca", "sala de computadores", "laboratorio"][i]
    visitors = (12 + i, 16 + 2 * i, 9 + i)
    monday, tuesday, wednesday = visitors
    data = f"Una {service} registró {monday} visitas el lunes, {tuesday} el martes y {wednesday} el miércoles."
    return (
        _number(
            "extraer-dato",
            f"{data} ¿Cuántas visitas registró el miércoles?",
            wednesday, (monday, tuesday, sum(visitors), max(visitors) - min(visitors)),
            f"El valor que el registro asocia con miércoles es {wednesday}.",
        ),
        _number(
            "sumar-categorias",
            f"{data} ¿Cuántas visitas hubo en los dos primeros días juntos?",
            monday + tuesday, (sum(visitors), monday + wednesday, tuesday + wednesday, tuesday - monday),
            f"Se toman lunes y martes. La suma de {monday} y {tuesday} es {monday + tuesday}.",
        ),
        _number(
            "contrastar-categorias",
            f"{data} ¿Cuántas visitas más recibió el martes que el miércoles?",
            tuesday - wednesday, (tuesday + wednesday, monday - wednesday, tuesday, wednesday, tuesday - monday),
            f"Se resta el dato de miércoles al de martes. La diferencia es {tuesday - wednesday}.",
        ),
    )


def _frequency(i: int) -> tuple[Question, Question, Question]:
    count = 6 + i
    all_count = 4 * count
    label = ["la tarde", "el sábado", "la opción virtual"][i]
    return (
        _number(
            "proporcion-desde-frecuencia",
            f"De {all_count} personas encuestadas, {count} eligieron {label}. ¿Cuál es la frecuencia relativa de esa opción?",
            Fraction(1, 4), (Fraction(3, 4), Fraction(1, 3), Fraction(1, count), Fraction(count, all_count - count)),
            f"La opción se eligió {count} veces de {all_count}. Esa fracción se reduce a 1/4.",
        ),
        _number(
            "frecuencia-desde-proporcion",
            f"En otra encuesta, 3/8 de {8 * count} participantes prefirieron {label}. ¿Cuántos participantes fueron?",
            3 * count, (count, 5 * count, 8 * count, 4 * count),
            f"Cada octavo equivale a {count} personas. Tres octavos representan {3 * count} personas.",
        ),
        _number(
            "frecuencia-del-complemento",
            f"En un grupo de {all_count} personas, {count} escogieron {label} y las demás escogieron la única alternativa. ¿Qué porcentaje eligió la alternativa?",
            75, (25, 100, 50, 4),
            "Como 1/4 eligió la primera opción, 3/4 eligieron la alternativa. Tres cuartos son 75 %.", "%",
        ),
    )


def _mean(i: int) -> tuple[Question, Question, Question]:
    center = 14 + i
    low, high = center - 3, center + 5
    values = low, center - 2, high
    subject = ["tiempos de montaje", "tiempos de traslado", "tiempos de espera"][i]
    return (
        _number(
            "media-directa",
            f"Un registro de {subject} muestra {values[0]}, {values[1]} y {values[2]} minutos. ¿Cuál es el promedio de los tres registros?",
            center, (center - 2, sum(values), high, high - low),
            f"Los tres tiempos suman {sum(values)} minutos. Al repartir esa suma entre tres registros se obtiene {center}.", "min",
        ),
        _number(
            "despejar-un-registro",
            f"De tres mediciones de {subject} se conoce la media de {center} minutos. Dos valores fueron {values[0]} y {values[1]} minutos. ¿Cuál fue el tercer valor?",
            high, (center, high + 2, high - 2, sum(values)),
            f"Para que la media sea {center}, la suma debe ser {3 * center}. Al restar los dos valores conocidos queda {high}.", "min",
        ),
        _number(
            "variacion-de-la-media",
            f"Cuatro mediciones de {subject} dieron una media de {center} minutos. Solo una se corrigió y aumentó 8 minutos. ¿Cuál es la media corregida?",
            center + 2, (center + 8, center + 4, center, center - 2),
            "La suma de los cuatro datos aumenta 8 minutos. La media aumenta 8 ÷ 4 = 2 minutos.", "min",
        ),
    )


def _median(i: int) -> tuple[Question, Question, Question]:
    m = 11 + i
    activity = ["atletismo", "robótica", "música"][i]
    odd = (m + 5, m - 5, m, m + 1, m - 2)
    even = (m + 7, m - 2, m + 2, m - 4)
    return (
        _number(
            "mediana-impar",
            f"Los tiempos de una actividad de {activity} fueron {', '.join(map(str, odd))} minutos. ¿Cuál es la mediana?",
            m, (m + 1, m - 2, m - 5, m + 5),
            f"Se ordenan los cinco datos. La tercera posición queda ocupada por {m}, con dos datos a cada lado.", "min",
        ),
        _number(
            "mediana-par",
            f"En una actividad de {activity} se anotaron {', '.join(map(str, even))} minutos. ¿Cuál es la mediana de los cuatro datos?",
            m, (m - 2, m + 2, m + 7, m - 4),
            f"Los datos centrales al ordenar son {m - 2} y {m + 2}. Su promedio es {m}.", "min",
        ),
        _choice(
            "mediana-y-extremos",
            f"En una actividad de {activity} los cinco tiempos ordenados son {m - 4}, {m - 2}, {m}, {m + 2} y {m + 4} minutos. Si solo aumentan el último tiempo, ¿qué sucede con la mediana?",
            "Se mantiene igual",
            ("Aumenta", "Disminuye", "Pasa a ser el promedio de los extremos"),
            f"El cambio afecta el dato que ocupa el último lugar. El tercero, {m}, conserva su posición y su valor.",
        ),
    )


def _range(i: int) -> tuple[Question, Question, Question]:
    low, high = 6 + i, 19 + 2 * i
    activity = ["recorridos en bicicleta", "salidas pedagógicas", "caminatas barriales"][i]
    return (
        _number(
            "rango-directo",
            f"En el registro de {activity}, la distancia mínima fue {low} km y la máxima {high} km. ¿Cuál fue el rango?",
            high - low, (low, high, high + low, high - low + 1),
            f"El rango es la diferencia entre el máximo y el mínimo, {high} − {low} = {high - low}.", "km",
        ),
        _number(
            "recuperar-extremo",
            f"Las distancias de un programa de {activity} tienen rango de {high - low} km y un máximo de {high} km. ¿Cuál es la distancia mínima?",
            low, (high, high - low, high + low, low + 1),
            f"El mínimo más el rango da el máximo. Al despejar se obtiene {high} − {high - low} = {low}.", "km",
        ),
        _choice(
            "efecto-de-traslacion",
            f"Se descubre que todos los recorridos de {activity} tenían un tramo adicional de 2 km. Al sumarlo a cada distancia registrada, ¿qué sucede con el rango?",
            "Se mantiene igual",
            ("Aumenta 2 km", "Disminuye 2 km", "Se duplica"),
            "El máximo y el mínimo aumentan 2 km. Al restarlos, ambos incrementos se cancelan.",
        ),
    )


def _flat_and_rate(i: int) -> tuple[Question, Question, Question]:
    fixed, per_unit, units = 6500 + 500 * i, 1400 + 200 * i, 4 + i
    service = ["alquiler de bicicleta", "entrega en camión", "visita guiada"][i]
    total = fixed + per_unit * units
    return (
        _number(
            "fijo-mas-variable",
            f"Un servicio de {service} cobra {_display(fixed, 'COP')} de base más {_display(per_unit, 'COP')} por unidad. ¿Cuánto cuesta usar {units} unidades?",
            total, (fixed * units + per_unit, per_unit * units, fixed + per_unit, total + per_unit),
            f"El cargo de base se paga una vez. Luego se suman {units} cargos de {_display(per_unit, 'COP')}, para un total de {_display(total, 'COP')}.", "COP",
        ),
        _number(
            "despejar-consumo",
            f"Un servicio de {service} cobra {_display(fixed, 'COP')} de base más {_display(per_unit, 'COP')} por unidad. Una factura suma {_display(total, 'COP')}. ¿Cuántas unidades se usaron?",
            units, (units + 1, units + 2, units - 1, units * 2),
            f"Se resta el cargo fijo. Lo que queda equivale a {units} × {_display(per_unit, 'COP')}. Dividirlo por el precio unitario da {units}.",
        ),
        _choice(
            "identificar-modelo",
            f"En un servicio de {service}, B significa el cargo de base, R la tarifa por unidad y n el número de unidades. ¿Qué expresión da el total?",
            "B + R × n", ("(B + R) × n", "B × n + R", "B + R + n"),
            "El cargo B se suma una sola vez. Solo la tarifa R se multiplica por las unidades utilizadas.",
        ),
    )


def _break_even(i: int) -> tuple[Question, Question, Question]:
    per_unit = 900 + i * 100
    delta = 300 + 50 * i
    cross = 6 + i
    fixed = cross * delta
    topic = ["impresiones a color", "envíos en bicicleta", "horas de ensayo"][i]
    return (
        _number(
            "igualar-cargos",
            f"Dos planes para {topic} cobran así. A cuesta {_display(per_unit + delta, 'COP')} por unidad. B cobra {_display(fixed, 'COP')} fijos más {_display(per_unit, 'COP')} por unidad. ¿En cuántas unidades cuestan lo mismo?",
            cross, (cross - 1, cross + 1, cross + 2, cross * 2),
            f"El plan B ahorra {_display(delta, 'COP')} en cada unidad frente a A. El ahorro iguala su cargo fijo al usar {cross} unidades.",
        ),
        _choice(
            "elegir-segun-consumo",
            f"Dos planes de {topic} valen lo mismo con {cross} unidades. A tiene tarifa mayor por unidad y no cobra cargo fijo. B tiene tarifa menor y sí cobra fijo. ¿Cuál conviene usar con {cross + 3} unidades?",
            "El plan B", ("El plan A", "Cuestan lo mismo", "No se puede determinar con estos datos"),
            "A partir del punto de equilibrio, el total de A aumenta más por cada unidad adicional. Para un consumo mayor conviene B.",
        ),
        _number(
            "ahorro-tras-el-cruce",
            f"Los dos planes de {topic} valen lo mismo con {cross} unidades. A cobra {_display(per_unit + delta, 'COP')} por unidad y B cobra {_display(per_unit, 'COP')} por unidad. ¿Cuánto se ahorra con B al usar {cross + 3} unidades?",
            3 * delta, (delta, 2 * delta, cross * delta, 4 * delta),
            f"Las primeras {cross} unidades dejan los totales iguales. En las 3 adicionales B ahorra {_display(delta, 'COP')} por unidad.", "COP",
        ),
    )


def _retail(i: int) -> tuple[Question, Question, Question]:
    good = ["botellas de agua", "cuadernos", "barras de cereal"][i]
    a, b, units = 1500 + 250 * i, 1250 + 200 * i, 8 + 2 * i
    return (
        _choice(
            "comparar-paquetes",
            f"Para comprar {good}, la tienda A vende paquetes de 4 por {_display(4 * a, 'COP')} y B paquetes de 5 por {_display(5 * b, 'COP')}. ¿Qué tienda tiene el menor costo por unidad?",
            "Tienda B", ("Tienda A", "Tienen el mismo costo por unidad", "La comparación es imposible sin comprar un paquete"),
            f"Al dividir cada precio por su cantidad, A cuesta {_display(a, 'COP')} por unidad y B cuesta {_display(b, 'COP')}.",
        ),
        _number(
            "minimo-de-paquetes",
            f"Para un grupo de {units} personas se necesita una unidad de {good} por persona. Los paquetes traen 3 unidades. ¿Cuántos paquetes completos se deben comprar como mínimo?",
            (units + 2) // 3, (units // 3 - 1, (units + 2) // 3 + 1, (units + 2) // 3 + 2, units),
            f"Se divide {units} entre 3. Hacen falta {(units + 2) // 3} paquetes completos para cubrir el total.",
        ),
        _number(
            "pagar-segun-capacidad",
            f"{good.capitalize()} se venden en paquetes de 6 por {_display(6 * b, 'COP')}. Para cubrir {units} unidades, ¿qué suma mínima se paga si solo venden paquetes completos?",
            12 * b, (6 * b, 18 * b, units * b, 24 * b),
            f"Un paquete no alcanza y el segundo cubre la cantidad. El costo de dos paquetes es {_display(12 * b, 'COP')}.", "COP",
        ),
    )


def _inverse(i: int) -> tuple[Question, Question, Question]:
    n = 3 + i
    y = 12 + 4 * i
    action = ["organizar una bodega", "preparar material de una feria", "armar un escenario"][i]
    return (
        _number(
            "duplicar-equipo",
            f"{n} personas tardan {y} horas en {action}. Todas trabajan al mismo ritmo y se reparte la misma labor sin estorbos. ¿Cuánto tardan {2 * n} personas?",
            y // 2, (y, y * 2, y - 2, y // 4),
            f"Cada persona trabaja al mismo ritmo, así que duplicar el equipo permite repartir la misma tarea en la mitad del tiempo, {y // 2} h.", "h",
        ),
        _number(
            "equipo-para-plazo",
            f"{n} personas tardan {y} horas en {action}. Con personas igualmente productivas y la misma labor divisible, ¿cuántas personas se requieren para terminar en {y // 4} horas?",
            n * 4, (n * 2, n * 3, n + 4, n * 5),
            f"La labor equivale a {n * y} persona-horas. Al dividir por el nuevo plazo de {y // 4} horas se requieren {n * 4} personas.",
        ),
        _choice(
            "reconocer-invariante",
            f"Un grupo va a {action} y calcula el tiempo al variar el tamaño de un equipo de rendimiento uniforme. Si la labor es fija y divisible, ¿qué expresión permanece constante?",
            "Personas multiplicadas por horas",
            ("Personas sumadas a horas", "Personas divididas por horas", "Horas menos personas"),
            "El producto mide el trabajo total en persona-horas. Con más personas, baja el tiempo de forma inversa.",
        ),
    )


def _slope(i: int) -> tuple[Question, Question, Question]:
    base, rate = 16 + 4 * i, 3 + i
    item = ["el depósito de la huerta", "el tanque de un vivero", "el recipiente del laboratorio"][i]
    return (
        _number(
            "pendiente-positiva",
            f"En {item} había {base + 2 * rate} L después de 2 minutos y {base + 5 * rate} L después de 5 minutos. ¿Cuál fue el cambio neto promedio por minuto?",
            rate, (rate * 3, rate * 2, rate + 1, base),
            f"En tres minutos se agregaron {3 * rate} L. La tasa de cambio es {3 * rate} ÷ 3 = {rate} L/min.", "L/min",
        ),
        _number(
            "volumen-inicial",
            f"Se llena {item} a una tasa constante de {rate} L/min. Tras 4 minutos hay {base + 4 * rate} L. ¿Cuántos litros había al inicio?",
            base, (base + 4 * rate, rate * 4, base - rate, base + rate),
            f"En cuatro minutos entraron {4 * rate} L. Se restan del volumen de ese momento para hallar el inicial.", "L",
        ),
        _number(
            "pendiente-negativa",
            f"En {item} había {base + 6 * rate} L a las 8:00 y {base + 2 * rate} L cuatro minutos después. ¿Cuál es la variación promedio por minuto, con su signo?",
            -rate, (rate, -4 * rate, 4 * rate, 0),
            f"El volumen disminuyó {4 * rate} L en 4 minutos. El cambio por minuto es −{rate} L/min.", "L/min",
        ),
    )


def _perimeter(i: int) -> tuple[Question, Question, Question]:
    length, width = 11 + 3 * i, 6 + i
    site = ["patio", "huerto", "parque infantil"][i]
    perimeter = 2 * (length + width)
    return (
        _number(
            "rectangulo-borde",
            f"El {site} tiene forma rectangular. Mide {length} m de largo y {width} m de ancho. ¿Cuánto mide todo su contorno?",
            perimeter, (length + width, length * width, length + 2 * width, 2 * length + width),
            f"Hay dos lados de {length} m y dos de {width} m. Su suma es {perimeter} m.", "m",
        ),
        _number(
            "perimetro-con-apertura",
            f"Van a cercar un {site} rectangular de {length} m por {width} m pero dejarán una entrada de 3 m sin cerca. ¿Cuántos metros de cerca requieren?",
            perimeter - 3, (perimeter, perimeter + 3, length + width - 3, length * width - 3),
            f"El contorno completo mide {perimeter} m. La entrada queda libre, así que se descuentan 3 m.", "m",
        ),
        _number(
            "ancho-desde-perimetro",
            f"Una ampliación rectangular del {site} tiene {perimeter} m de perímetro y {length} m de largo. ¿Cuál es su ancho?",
            width, (length, length + width, width * 2, width + 1),
            f"La mitad del perímetro es la suma de un largo y un ancho. Luego se resta el largo a {perimeter // 2}.", "m",
        ),
    )


def _compound_area(i: int) -> tuple[Question, Question, Question]:
    a, b, c, d = 9 + 2 * i, 7 + i, 3 + i, 2
    removed = c * d
    remaining = a * b - removed
    place = ["sala de exposiciones", "zona de juegos", "terraza"][i]
    return (
        _number(
            "area-con-hueco",
            f"Una {place} rectangular mide {a} m por {b} m. Se excluye una esquina rectangular de {c} m por {d} m. ¿Qué área queda?",
            remaining, (a * b, removed, (a - c) * (b - d), a * b + removed),
            f"El área inicial es {a * b} m² y el recorte ocupa {removed} m². La diferencia es {remaining} m².", "m²",
        ),
        _number(
            "areas-adyacentes",
            f"Una {place} se forma al unir sin traslapo un rectángulo de {a} por {b} m y otro de {c} por {d} m. ¿Cuál es el área total?",
            a * b + removed, (remaining, a * b, (a + c) * (b + d), a + b + c + d),
            f"Se calcula el área de cada rectángulo. Como no se traslapan, sus áreas se suman.", "m²",
        ),
        _number(
            "contar-piezas-por-area",
            f"El piso de una {place} tiene {remaining} m². Según el proveedor, cada caja cubre 2 m². Si solo venden cajas completas y no hay desperdicio, ¿cuántas cajas se necesitan como mínimo?",
            (remaining + 1) // 2, ((remaining + 1) // 2 - 1, (remaining + 1) // 2 + 1, remaining, remaining * 2),
            f"Se divide el área del piso entre la cobertura por caja y se redondea hacia arriba si hace falta. Se requieren {(remaining + 1) // 2} cajas.",
        ),
    )


def _scale(i: int) -> tuple[Question, Question, Question]:
    scale, length = [50, 100, 200][i], 4 + i
    roadmap = ["plano de una sala", "mapa de un vivero", "plano de un pabellón"][i]
    return (
        _number(
            "longitud-real",
            f"En un {roadmap} a escala 1:{scale}, un segmento mide {length} cm. ¿Qué longitud tiene en el espacio real?",
            length * scale, (length, length + scale, 2 * length * scale, scale),
            f"Cada centímetro del plano representa {scale} cm reales. El segmento corresponde a {length} × {scale} = {length * scale} cm.", "cm",
        ),
        _number(
            "longitud-dibujada",
            f"Un {roadmap} usa escala 1:{scale}. Un muro de {length * scale} cm aparece a escala. ¿Cuánto debe medir en el dibujo?",
            length, (length * scale, scale, length + 2, length * 2),
            f"Para pasar de la medida real a la del dibujo se divide {length * scale} entre {scale}.", "cm",
        ),
        _number(
            "area-en-una-escala",
            f"Un {roadmap} usa escala 1:{scale}. En el dibujo, una figura ocupa 2 cm². ¿Cuántos centímetros cuadrados ocupa la región real?",
            2 * scale * scale, (2 * scale, scale * scale, 4 * scale, 2 * scale + 2),
            f"Cada dimensión lineal se multiplica por {scale}. Por eso el área se multiplica por {scale}².", "cm²",
        ),
    )


def _similarity(i: int) -> tuple[Question, Question, Question]:
    a, b, factor = 4 + i, 7 + 2 * i, 2 + i
    subject = ["una señal", "una maqueta", "una estructura metálica"][i]
    return (
        _number(
            "lado-correspondiente",
            f"Los triángulos de {subject} son semejantes. El pequeño tiene base de {a} cm y altura de {b} cm. El grande tiene base de {a * factor} cm. ¿Qué altura tiene el grande?",
            b * factor, (b + a * (factor - 1), b + factor, b, a * factor, b * (factor + 1)),
            f"El factor de escala entre bases es {factor}. La altura correspondiente se multiplica por ese mismo factor.", "cm",
        ),
        _choice(
            "certificar-semejanza",
            f"Dos triángulos de {subject} tienen un ángulo igual. Las longitudes de los dos lados que forman ese ángulo son {a} y {b} en uno, y {a * factor} y {b * factor} en el otro. ¿Por qué se puede concluir que son semejantes?",
            "El ángulo comprendido es igual y los dos pares de lados guardan la misma razón.",
            ("Todo par de triángulos que comparta un ángulo es semejante.", "Los dos triángulos tienen áreas iguales.", "Un lado cualquiera basta para probar semejanza."),
            "El criterio lado-ángulo-lado para semejanza exige lados correspondientes proporcionales y el mismo ángulo entre ellos.",
        ),
        _number(
            "area-vs-factor-lineal",
            f"Un triángulo de {subject} se amplía con factor {factor} en todas sus longitudes. Si su área original es 9 cm², ¿cuál es el área nueva?",
            9 * factor * factor, (9 * factor, 9 + factor, 9 * (2 * factor), 9 + factor * factor, 9 * (factor + 1)),
            f"Base y altura se multiplican por {factor}, así que el área se multiplica por {factor * factor}.", "cm²",
        ),
    )


def _volume(i: int) -> tuple[Question, Question, Question]:
    a, b, c = 4 + i, 3 + i, 6 + i
    subject = ["caja para donaciones", "caja de herramientas", "caja para empaques"][i]
    vol = a * b * c
    return (
        _number(
            "prisma-rectangular",
            f"Una {subject} tiene espacio interior de {a} dm de largo, {b} de ancho y {c} de alto. ¿Cuál es su volumen interior?",
            vol, (a * b, a + b + c, 2 * (a * b + b * c + a * c), vol + a * b),
            f"El volumen es el área de base por la altura: {a} × {b} × {c} = {vol} dm³.", "dm³",
        ),
        _number(
            "litros-desde-volumen",
            f"Una {subject} impermeable tiene una capacidad de {vol} dm³. ¿Cuántos litros puede contener totalmente llena?",
            vol, (vol * 10, vol * 1000, Fraction(vol, 10), vol + 1),
            "Cada decímetro cúbico equivale a un litro. Por eso coincide el número que mide su capacidad en ambas unidades.", "L",
        ),
        _number(
            "altura-desde-capacidad",
            f"Una {subject} rectangular tiene volumen de {vol} dm³ y base interior de {a * b} dm². ¿Cuál es la altura interior?",
            c, (a * b, a + b, vol, c + 1, c * 2),
            f"Dividir el volumen por el área de la base da la altura. El resultado es {vol} ÷ {a * b} = {c} dm.", "dm",
        ),
    )


def _relative_absolute(i: int) -> tuple[Question, Question, Question]:
    a, b = 40 + 10 * i, (40 + 10 * i) * 3
    delta_a, delta_b = a // 5, b // 10
    subject = ["visitantes a dos museos", "participantes en dos bibliotecas", "asistentes a dos ferias"][i]
    return (
        _choice(
            "interpretar-dos-incrementos",
            f"Se comparan {subject}. A pasa de {a} a {a + delta_a} y B de {b} a {b + delta_b}. ¿Qué afirmación describe ambos cambios?",
            "B suma más personas y A crece más en porcentaje.",
            ("A suma más personas y B crece más en porcentaje.", "A supera a B en ambas medidas.", "B supera a A en ambas medidas."),
            f"A suma {delta_a} personas, que son 20 % de {a}. B suma {delta_b}, que son 10 % de {b}.",
        ),
        _number(
            "puntos-porcentuales",
            f"En una encuesta a {subject}, la proporción que eligió una opción pasó de {20 + 5 * i} % a {30 + 5 * i} %. ¿Cuántos puntos porcentuales subió?",
            10, (20, 30, 100, 15),
            f"La diferencia en puntos porcentuales sale de restar {30 + 5 * i} − {20 + 5 * i}.", "puntos porcentuales",
        ),
        _number(
            "porcentaje-relativo-entre-porcentajes",
            f"Entre {subject}, la proporción que se inscribe con anticipación pasa de {20 + 5 * i} % a {30 + 5 * i} %. ¿Cuál es el aumento relativo frente a su valor inicial?",
            Fraction(1000, 20 + 5 * i), (10, 100, 100 - (30 + 5 * i), 30 + 5 * i),
            f"La subida es de 10 puntos y la base es {20 + 5 * i} %. El incremento relativo es 10 ÷ {20 + 5 * i} × 100.", "%",
        ),
    )


def _weighted(i: int) -> tuple[Question, Question, Question]:
    n, low, high = 10 + 2 * i, 60 + 2 * i, 90 + 2 * i
    topic = ["una prueba diagnóstica", "un concurso de cálculo", "un taller de gráficas"][i]
    total = (low + 2 * high) // 3
    return (
        _number(
            "media-de-grupos",
            f"En {topic}, un grupo de {n} estudiantes promedia {low} puntos y otro de {2 * n} estudiantes promedia {high}. ¿Cuál es el promedio de todos juntos?",
            total, ((low + high) // 2, high, low, (2 * low + high) // 3),
            f"El segundo grupo duplica al primero. Se suman los puntos estimados por grupo y el promedio queda ({low} + 2 × {high}) ÷ 3 = {total}.", "puntos",
        ),
        _number(
            "recuperar-media-grupo",
            f"En {topic}, entre {3 * n} estudiantes el promedio general es {total}. Un grupo de {n} promedia {low}. ¿Cuál es la media de los otros {2 * n}?",
            high, (total, low, total + 5, high + 5),
            f"Los puntos de los {3 * n} suman {3 * n * total}. El primer grupo aporta {n * low}. El saldo dividido entre {2 * n} es {high}.", "puntos",
        ),
        _choice(
            "ponderar-o-no",
            f"Dos grupos rindieron {topic} y tienen promedios distintos. Una persona quiere combinar ambos promedios dando a cada grupo el mismo peso. ¿En qué caso da exactamente el promedio de todos los estudiantes?",
            "Cuando ambos grupos tienen la misma cantidad de estudiantes.",
            ("Cuando el grupo más grande tiene un promedio más alto.", "Cuando ambos grupos hicieron el examen el mismo día.", "Cuando una nota de cada grupo coincide."),
            "Con el mismo tamaño, un promedio de grupos pesa igualmente a cada estudiante. Si los tamaños y las medias difieren, hay que ponderar por los tamaños.",
        ),
    )


def _sampling(i: int) -> tuple[Question, Question, Question]:
    wider = ["el colegio", "la biblioteca municipal", "el centro cultural"][i]
    subgroup = ["el club de ajedrez", "el grupo de lectores frecuentes", "el coro"][i]
    metric = ["qué actividad prefieren", "qué horario prefieren", "qué taller quieren"][i]
    n, fraction = 80 + 20 * i, [25, 40, 50][i]
    return (
        _choice(
            "detectar-sesgo-de-seleccion",
            f"Para saber {metric} entre todas las personas de {wider}, se encuesta solo a integrantes de {subgroup}. ¿Qué limita la conclusión?",
            "El subgrupo puede tener preferencias diferentes a las del resto.",
            ("La encuesta tiene demasiadas respuestas posibles.", "Una encuesta necesita incluir a toda la población.", "Las preferencias son siempre iguales dentro de un lugar."),
            "Elegir un subgrupo por conveniencia puede producir sesgo. Hace falta representar a todas las personas de interés.",
        ),
        _choice(
            "mejorar-seleccion",
            f"Van a estudiar {metric} entre quienes usan {wider} y prefieren trabajar con una muestra. ¿Qué plan representa mejor a la población?",
            "Tomar al azar personas de horarios y grupos de uso diferentes.",
            (f"Preguntar solo a {subgroup}.", "Preguntar solo a quienes contesten primero.", "Elegir a las amistades de quien encuesta."),
            "Cubrir varios grupos y usar azar dentro de ellos evita concentrar las respuestas en un único tipo de usuario.",
        ),
        _number(
            "muestra-proporcional",
            f"En {wider}, {fraction} % pertenece al segmento de la tarde. Quieren que una muestra de {n} personas conserve esa proporción. ¿Cuántas deben ser del segmento de la tarde?",
            n * fraction // 100, (n - n * fraction // 100 + 1, fraction, n, n * fraction // 100 + 5, n * fraction // 100 - 2),
            f"El segmento ocupa {fraction}/100 de la población. Aplicar esa fracción a {n} personas da {n * fraction // 100}.",
        ),
    )


def _counterexample(i: int) -> tuple[Question, Question, Question]:
    cost = 4 + i
    subject = ["bicicletas", "kayaks", "mesas plegables"][i]
    start = 2 + i
    return (
        _choice(
            "contraejemplo-cargo-fijo",
            f"Alquilar {subject} cuesta {start} mil pesos de base y {cost} mil pesos por hora. Alguien afirma que duplicar el tiempo siempre duplica el total. ¿Qué observación lo contradice?",
            f"Una hora cuesta {start + cost} mil y dos horas cuestan {start + 2 * cost} mil.",
            (f"Una hora cuesta {cost} mil y dos cuestan {2 * cost} mil.", f"Dos horas cuestan exactamente el doble de {start + cost} mil.", "Ambos cobros coinciden al usar el mismo tiempo."),
            "El cargo fijo aparece una sola vez en cada caso. Por eso el precio de dos horas es menor que el doble del precio de una.",
        ),
        _choice(
            "limites-de-ejemplo",
            f"Una promoción de alquiler de {subject} muestra una tabla. Una hora cuesta {cost} mil y tres horas cuestan {3 * cost} mil. Sin información adicional, ¿qué respalda esa tabla?",
            "Esos dos valores coinciden con una tarifa proporcional, aunque faltan más datos para afirmar que todos lo hacen.",
            ("Prueba que todos los tiempos tienen un precio proporcional.", "Demuestra que existe un cargo fijo positivo.", "Demuestra que hay descuento en todas las compras."),
            "Los cocientes total/horas son iguales en los dos ejemplos. Un tercer valor todavía podría romper la regla.",
        ),
        _choice(
            "comprobar-cociente",
            f"En el alquiler de {subject}, 2 horas cuestan {2 * cost} mil y 5 horas, {5 * cost - 1} mil. ¿Cómo se comprueba que esos datos contradicen una tarifa proporcional?",
            "Al dividir cada total entre sus horas se obtienen tarifas distintas.",
            ("Basta señalar que una compra cuesta más que la otra.", "Se suman los precios y se comparan con la suma de horas.", "Se verifica que las horas son números enteros."),
            f"El primer cociente vale {cost}. El segundo es {5 * cost - 1}/5 y queda por debajo. Una tarifa proporcional tendría cociente constante.",
        ),
    )


def _compound_change(i: int) -> tuple[Question, Question, Question]:
    initial = [40000, 48000, 60000][i]
    percent = [20, 25, 40][i]
    item = ["un abono deportivo", "una inscripción de curso", "un kit de herramientas"][i]
    high = initial * (100 + percent) // 100
    low = high * (100 - percent) // 100
    return (
        _number(
            "aumento-y-descuento",
            f"El costo de {item} parte de {_display(initial, 'COP')}. Sube {percent} % y luego baja {percent} % sobre el nuevo valor. ¿Cuál es el precio final?",
            low, (initial, high, initial * (100 - percent) // 100, initial * (100 + 2 * percent) // 100),
            f"Tras subir, cuesta {_display(high, 'COP')}. La rebaja se aplica sobre ese total. Queda {_display(low, 'COP')}.", "COP",
        ),
        _number(
            "perdida-relativa-acumulada",
            f"El costo de {item} primero sube {percent} % y luego baja {percent} % respecto del valor aumentado. ¿Cuánto perdió frente al precio original, expresado en porcentaje?",
            Fraction(percent * percent, 100), (0, percent, percent * 2, Fraction(percent, 2)),
            f"Multiplicar (1 + {percent}/100) por (1 − {percent}/100) da 1 − ({percent}/100)². La pérdida es {percent}² ÷ 100 por ciento.", "%",
        ),
        _choice(
            "orden-con-la-misma-base-relativa",
            f"Para {item} se comparan dos órdenes, subir {percent} % y luego bajar {percent} %, o aplicar primero la rebaja. Cada cambio se calcula sobre el valor vigente. ¿Qué ocurre con el precio final si se invierte el orden?",
            "Se conserva el mismo precio final.",
            ("Queda más alto si primero se aplica la rebaja.", "Queda más bajo si primero se aplica la rebaja.", "Siempre regresa al precio original."),
            "En ambos órdenes se multiplican los mismos dos factores de cambio. El orden de esas dos multiplicaciones no cambia el resultado.",
        ),
    )


def _linear_model(i: int) -> tuple[Question, Question, Question]:
    slope, intercept = [3, 4, 6][i], [14, 19, 25][i]
    subject = ["inventario de repuestos", "registro de cuadernos", "archivo de registros"][i]
    return (
        _number(
            "extrapolacion-justificada",
            f"Un {subject} crece a ritmo constante. En la semana 2 tiene {intercept + 2 * slope} unidades y en la 5, {intercept + 5 * slope}. Si se mantiene ese ritmo, ¿cuántas tendrá en la semana 8?",
            intercept + 8 * slope, (intercept + 5 * slope, (intercept + 5 * slope) * 2, intercept + 7 * slope, 8 * slope),
            f"En tres semanas se agregan {3 * slope} unidades, así que una semana agrega {slope}. Después de la semana 5 se suman otras {3 * slope}.",
        ),
        _number(
            "umbral-de-modelo-lineal",
            f"Un {subject} comienza con {intercept} unidades y gana {slope} unidades cada semana. ¿En qué semana alcanza {intercept + 7 * slope} unidades?",
            7, (5, 6, 8, 7 * slope),
            f"La meta requiere agregar {7 * slope} unidades. A {slope} por semana, eso toma 7 semanas.",
        ),
        _choice(
            "supuesto-para-extrapolar",
            f"Un {subject} tiene {intercept + 2 * slope} unidades en la semana 2 y {intercept + 5 * slope} en la semana 5. ¿Qué supuesto se necesita para extrapolar con un modelo lineal de ritmo constante?",
            "El incremento por semana se mantiene fuera del tramo observado.",
            ("El total es cero en la semana inicial.", "El inventario se duplica cada semana.", "Todos los registros intermedios tienen el mismo valor."),
            "Dos observaciones permiten ajustar una recta a esos datos. Predecir fuera del intervalo necesita el supuesto de que la pendiente sigue siendo la misma.",
        ),
    )


def _intersection(i: int) -> tuple[Question, Question, Question]:
    start, rise, fall, cross = 24 + 3 * i, 3 + i, 2 + i, 4 + i
    second = start + (rise + fall) * cross
    a, b = [("recipiente A", "recipiente B"), ("estanque A", "estanque B"), ("tanque A", "tanque B")][i]
    return (
        _number(
            "interseccion-dos-pendientes",
            f"El {a} parte con {start} L y gana {rise} L/min. El {b} parte con {second} L y pierde {fall} L/min. ¿En cuántos minutos hay el mismo volumen en ambos?",
            cross, (cross - 1, cross + 1, second - start, cross * 2),
            f"La diferencia inicial de {second - start} L disminuye {rise + fall} L cada minuto. Dividir esos valores da {cross} min.", "min",
        ),
        _number(
            "valor-en-el-cruce",
            f"El {a} y el {b} tienen el mismo volumen tras {cross} minutos. A empieza con {start} L y gana {rise} L/min. ¿Cuál es el volumen en cada uno en el instante del cruce?",
            start + rise * cross, (start, second, rise * cross, start + fall * cross, start - rise),
            f"Para A se suman {cross} aportes de {rise} L a sus {start} L iniciales. B tiene ese mismo volumen al cruzarse.", "L",
        ),
        _choice(
            "orden-tras-cruzarse",
            f"En {cross} minutos los volúmenes del {a} y del {b} son iguales. Antes y después de ese instante A sigue llenándose y B sigue vaciándose. ¿Cuál tiene más volumen un minuto después del cruce?",
            "A tiene mayor volumen que B.",
            ("B tiene mayor volumen que A.", "Siguen teniendo el mismo volumen.", "Se necesita conocer el volumen al inicio para compararlos."),
            "En el cruce tienen el mismo volumen. Durante el minuto siguiente A aumenta y B disminuye, lo que pone a A por encima de B.",
        ),
    )


def _geometric_growth(i: int) -> tuple[Question, Question, Question]:
    factor, initial = [2, 3, 4][i], [5, 6, 7][i]
    subject = ["un árbol de decisiones", "una cuadrícula de mosaicos", "un modelo de señales"][i]
    return (
        _number(
            "avanzar-por-etapas",
            f"En {subject} se comienza con {initial} elementos. Cada etapa multiplica el total por {factor}. ¿Cuántos elementos hay después de completar tres etapas?",
            initial * factor ** 3, (initial * factor * 3, initial + 3 * factor, initial * factor ** 2, initial * factor ** 4),
            f"Se aplican tres multiplicaciones consecutivas. El total es {initial} × {factor}³ = {initial * factor ** 3}.",
        ),
        _number(
            "etapas-hasta-la-meta",
            f"En {subject} se parte de {initial} elementos y el total se multiplica por {factor} en cada etapa. ¿Cuántas etapas se requieren para llegar a {initial * factor ** 4} elementos?",
            4, (2, 3, 5, factor * 4),
            f"Dividir el total final por el inicial da {factor ** 4}, que equivale a {factor} elevado a 4. Por eso se aplicaron cuatro etapas.",
        ),
        _choice(
            "reconocer-evidencia-multiplicativa",
            f"Los totales consecutivos de {subject} son {initial}, {initial * factor}, {initial * factor ** 2} y {initial * factor ** 3}. ¿Qué comparación apoya un modelo de crecimiento multiplicativo?",
            f"Cada total se obtiene al multiplicar el anterior por {factor}.",
            ("La diferencia entre valores consecutivos es siempre la misma.", "Cada total es el anterior más 1.", "El total de cada etapa coincide con su número de etapa."),
            "La razón entre dos totales consecutivos se mantiene. Ese patrón, y no una diferencia constante, corresponde al crecimiento multiplicativo.",
        ),
    )


def _quadratic(i: int) -> tuple[Question, Question, Question]:
    half = 7 + i * 2
    maximum = 42 + i * 5
    site = ["una huerta escolar", "un jardín barrial", "un patio comunal"][i]
    early, late = half - 2, half + 2
    return (
        _number(
            "maximo-producto-con-suma-fija",
            f"Reservan {2 * half} m de cerca para tres lados de {site}, con un muro como cuarto lado. Si x es el ancho perpendicular al muro, el área es x × ({2 * half} − 2x). ¿Qué ancho maximiza esa área?",
            Fraction(half, 2), (half, half - 1, Fraction(half, 4), half + 1, Fraction(half + 1, 2)),
            f"El área es una parábola hacia abajo que se anula en x = 0 y x = {half}. El máximo cae en el punto medio entre sus raíces.", "m",
        ),
        _number(
            "altura-del-vertice",
            f"En una simulación para {site}, el indicador Q(x) = {maximum} − (x − {half})². ¿Cuál es el valor máximo posible de Q?",
            maximum, (half, maximum - 1, maximum + 1, maximum - half),
            f"Se resta un cuadrado que nunca es negativo. Su menor valor es 0 y ocurre en x = {half}, así que el máximo de Q es {maximum}.",
        ),
        _choice(
            "simetria-del-modelo",
            f"Un indicador para {site} usa Q(x) = {maximum} − (x − {half})². ¿Qué ocurre al comparar los valores en x = {early} y x = {late}?",
            "Los dos valores son iguales.",
            (f"Q({early}) es mayor.", f"Q({late}) es mayor.", "Los dos valores son iguales a cero."),
            f"Los dos valores de x están a dos unidades de {half}. Al elevar al cuadrado cualquiera de los desplazamientos, se resta el mismo valor 4.",
        ),
    )


def _composition(i: int) -> tuple[Question, Question, Question]:
    pack, discount = [4, 5, 6][i], [20, 25, 10][i]
    per_pack, fee, n = [20000, 24000, 30000][i], [4000, 6000, 5000][i], 3 + i
    noun = ["folletos", "libretas", "marcadores"][i]
    net = per_pack * (100 - discount) // 100
    return (
        _number(
            "componer-dos-tarifas",
            f"Una tienda vende paquetes de {pack} {noun} por {_display(per_pack, 'COP')} cada uno. Aplica {discount} % de descuento a los productos y suma {_display(fee, 'COP')} de envío sin descuento. ¿Cuánto se paga por {n} paquetes?",
            n * net + fee, (n * net, n * per_pack + fee, (n * per_pack + fee) * (100 - discount) // 100, n * (net + fee)),
            f"Cada paquete queda en {_display(net, 'COP')}. Se multiplica por {n} y al resultado se suma el envío completo de {_display(fee, 'COP')}.", "COP",
        ),
        _number(
            "componer-para-una-cantidad",
            f"Se quieren al menos {n * pack - 1} {noun}. Cada paquete trae {pack} y cuesta {_display(per_pack, 'COP')}. Los paquetes completos tienen {discount} % de descuento. ¿Cuánto cuestan todos los paquetes necesarios, sin envío?",
            n * net, ((n - 1) * net, n * per_pack, (n + 1) * net, n * net + fee),
            f"Se redondea hacia arriba la cantidad de paquetes, así que hacen falta {n}. Se multiplica ese número por {_display(net, 'COP')}, que es el precio descontado.", "COP",
        ),
        _choice(
            "orden-de-composicion",
            f"Para el pedido de {noun}, f(n) calcula el subtotal de los productos y g(x) aplica el descuento al monto x. Luego se suma un envío fijo E sin descuento. ¿Qué expresión representa el cobro total?",
            "g(f(n)) + E", ("g(f(n) + E)", "f(g(n)) + E", "g(f(n)) × E"),
            "El subtotal f(n) se calcula primero. Solo ese monto pasa por el descuento g. Después se suma el envío fijo E.",
        ),
    )


_BLOCKS = (
    (
        "cimentacion", "numeros", "Números y proporciones",
        "Compara cantidades con fracciones, razones, tasas y porcentajes.",
        (
            Lesson(
                "fracciones-equivalentes", "Reconoce fracciones equivalentes",
                "Reexpresa una misma parte del todo usando diferentes particiones.",
                "Una fracción indica cuántas partes se toman y en cuántas partes iguales se divide el todo. Si cada parte se divide de la misma manera, el numerador y el denominador cambian por el mismo factor.",
                "En una bitácora, 3/4 y 9/12 representan el mismo avance. Para verlo, divide cada cuarto en tres partes iguales. El total pasa de 4 a 12 partes y el avance pasa de 3 a 9.",
                _fractions,
            ),
            Lesson(
                "comparar-razones", "Compara mezclas y razones",
                "Distingue entre la razón de dos partes y la proporción de una parte en el total.",
                "Una razón compara cantidades en un orden. Para comparar dos razones, expresa las cantidades por la misma base. Para hallar la proporción de una categoría, usa como denominador la suma de todas las categorías.",
                "Una mezcla contiene 3 vasos de concentrado y 9 de agua. La razón concentrado a agua es 3 a 9. La fracción del concentrado en toda la mezcla es 3/12, que se reduce a 1/4.",
                _ratios,
            ),
            Lesson(
                "tasa-unitaria", "Calcula una tasa unitaria",
                "Usa el valor de una unidad para calcular costos y cantidades.",
                "Una tasa unitaria expresa cuánto corresponde a una unidad. Divide el total por la cantidad y conserva sus unidades. Para calcular el número máximo de piezas indivisibles, considera el resto del presupuesto.",
                "Si 5 libretas iguales cuestan 15.000 COP, cada una cuesta 3.000 COP. Con 22.000 COP se pueden comprar 7 y sobra 1.000 COP.",
                _unit_rate,
            ),
            Lesson(
                "descuentos", "Interpreta un descuento",
                "Distingue monto de la rebaja, precio final y precio original.",
                "Un p % de descuento elimina p partes por cada 100 del valor original. El precio final conserva las otras 100 − p partes. Para recuperar el original a partir del final, divide por el factor que quedó.",
                "Un bolso de 80.000 COP con 25 % de descuento pierde 20.000 COP. Queda en 60.000 COP. Esos 60.000 representan 75/100 del precio original.",
                _discounts,
            ),
            Lesson(
                "aumentos-porcentuales", "Mide aumentos porcentuales",
                "Calcula un aumento y compara el cambio con la cantidad inicial.",
                "El aumento absoluto es lo que se agrega. Para hallar el aumento relativo, divide ese cambio entre el valor inicial y multiplícalo por 100. El valor inicial funciona como referencia.",
                "Una biblioteca pasa de 50 a 60 inscripciones. Ganó 10. Como 10/50 = 1/5, el aumento fue de 20 % sobre la cantidad inicial.",
                _increases,
            ),
        ),
    ),
    (
        "cimentacion", "estadistica", "Tablas y estadística",
        "Lee registros y elige una medida para resumir los datos.",
        (
            Lesson(
                "lectura-de-registros", "Lee datos de un registro",
                "Ubica valores y calcula totales y diferencias pertinentes.",
                "Un registro vincula categorías con datos. Identifica primero la categoría pedida. Si se pregunta «en total» puede hacer falta sumar valores. Si se pregunta «cuántos más», se suele comparar con una resta.",
                "El registro muestra 14 visitas el lunes, 17 el martes y 10 el miércoles. El lunes y el martes suman 31. El martes supera al miércoles por 7.",
                _table,
            ),
            Lesson(
                "frecuencia-relativa", "Expresa una frecuencia relativa",
                "Convierte conteos en fracciones y porcentajes.",
                "La frecuencia relativa compara los casos de interés con el total de casos. Puede escribirse como fracción o porcentaje. Si dos opciones cubren todos los casos, sus frecuencias relativas suman uno.",
                "Si 9 de 36 personas prefieren el turno de la tarde, la frecuencia relativa es 9/36 = 1/4 = 25 %. Las otras 27 personas representan 75 %.",
                _frequency,
            ),
            Lesson(
                "media-aritmetica", "Calcula una media aritmética",
                "Relaciona la suma de los datos con su promedio y la cantidad de registros.",
                "La media es la suma dividida entre el número de datos. Si corriges una medición, el cambio de la suma se reparte entre la misma cantidad de observaciones.",
                "Los tiempos 7, 8 y 12 minutos suman 27. Su media es 9 minutos. Si el último dato se corrige de 12 a 15, la suma sube a 30 y la media a 10.",
                _mean,
            ),
            Lesson(
                "mediana", "Encuentra la mediana",
                "Ordena un conjunto y determina el valor que queda en el centro.",
                "La mediana ocupa el centro de los datos ordenados. Con cantidad impar es el dato del medio. Con cantidad par, toma el promedio de los dos datos centrales.",
                "Con 3, 6, 9 y 20, los centrales son 6 y 9. La mediana es 15/2. Si el 20 cambia por 25, los centrales siguen siendo los mismos.",
                _median,
            ),
            Lesson(
                "rango", "Mide el rango de los datos",
                "Analiza la separación entre el mayor y el menor valor.",
                "El rango es la diferencia entre máximo y mínimo. Describe la amplitud de los datos. Si a cada dato se suma la misma cantidad, los extremos se desplazan juntos y el rango se conserva.",
                "Para distancias de 3, 8 y 12 km, el rango es 12 − 3 = 9 km. Si a todas se agregan 2 km, el nuevo rango es 14 − 5 = 9 km.",
                _range,
            ),
        ),
    ),
    (
        "relacion", "formulacion-ejecucion", "Costos y variación",
        "Construye y compara modelos para decisiones de consumo y planificación.",
        (
            Lesson(
                "cargo-fijo-y-tarifa", "Modela un cargo fijo y una tarifa",
                "Construye el costo total a partir de una base y un valor por unidad.",
                "El cargo fijo se paga una vez. El cargo variable se repite tantas veces como unidades se usen. Al deshacer el modelo, primero resta el cargo fijo y luego divide por el valor unitario.",
                "Un servicio cobra 3.000 COP de base y 1.200 COP por hora. Por 5 horas cobra 3.000 + 5 × 1.200 = 9.000 COP.",
                _flat_and_rate,
            ),
            Lesson(
                "punto-de-equilibrio", "Encuentra el punto de equilibrio",
                "Identifica cuándo empatan dos tarifas y cuál conviene a cada lado del empate.",
                "Para comparar dos planes usa la misma cantidad. Si un plan tiene cargo fijo y un precio unitario menor, la diferencia por unidad va compensando el fijo hasta llegar al empate.",
                "A cobra 1.500 COP por unidad. B cobra 3.000 COP más 1.000 por unidad. La diferencia de 500 COP por unidad compensa la base de B después de 6 unidades.",
                _break_even,
            ),
            Lesson(
                "paquetes-y-precios", "Compra por unidades o paquetes",
                "Distingue el menor precio unitario del menor gasto para una necesidad concreta.",
                "Al comparar empaques, divide cada precio por su contenido. Si solo se venden paquetes completos, ajusta la cantidad hacia arriba para cubrir lo necesario. Revisa también cuántas unidades sobran.",
                "Se necesitan 10 vasos y cada paquete trae 4. Dos paquetes dejan un faltante. Tres paquetes aportan 12 vasos y sobran 2.",
                _retail,
            ),
            Lesson(
                "variacion-inversa", "Reconoce una variación inversa",
                "Resuelve situaciones donde el producto de dos cantidades permanece constante.",
                "En una proporcionalidad inversa, multiplicar una cantidad por un factor divide la otra por ese mismo factor. Verifica qué condiciones sostienen el modelo, como la posibilidad de repartir una tarea de forma uniforme.",
                "Si 4 personas tardan 12 horas con el mismo ritmo y un trabajo repartible, la labor requiere 48 persona-horas. Ocho personas la terminarían en 6 horas bajo el mismo supuesto.",
                _inverse,
            ),
            Lesson(
                "pendiente", "Interpreta una pendiente",
                "Calcula la variación por unidad y explica el signo del cambio.",
                "La pendiente relaciona cuánto cambia la salida frente a cuánto cambia la entrada. Se divide la diferencia de salidas entre la diferencia correspondiente de entradas. Un valor negativo indica descenso.",
                "Un tanque pasa de 40 L a 28 L en 3 minutos. Su cambio medio es (28 − 40) ÷ 3 = −4 L/min.",
                _slope,
            ),
        ),
    ),
    (
        "relacion", "geometria-aplicada", "Medidas y escalas",
        "Usa planos, figuras, áreas y volúmenes para resolver problemas de medida.",
        (
            Lesson(
                "perimetro", "Mide el contorno de una figura",
                "Calcula perímetros y ajusta el resultado cuando se dejan aberturas.",
                "El perímetro suma la longitud del borde. En un rectángulo hay dos lados de cada medida. Si parte del borde queda abierta, resta las longitudes que no necesitan material.",
                "Un jardín rectangular de 8 m por 5 m tiene perímetro de 26 m. Si la entrada mide 2 m, hacen falta 24 m de cerca.",
                _perimeter,
            ),
            Lesson(
                "area-compuesta", "Descompón una superficie",
                "Suma regiones sin traslapo o resta recortes para obtener el área.",
                "Una figura compuesta puede dividirse en regiones más fáciles de medir. Cada parte debe contarse una sola vez. También puedes calcular un área grande que incluya la figura y restar lo que sobra.",
                "Una sala de 10 m por 6 m pierde un rincón de 2 m por 3 m. El área útil es 60 − 6 = 54 m².",
                _compound_area,
            ),
            Lesson(
                "escalas", "Convierte medidas de un plano",
                "Usa el factor de escala correcto al transformar longitudes o áreas.",
                "En escala 1:n, una unidad dibujada equivale a n unidades reales. Para un área hay dos dimensiones que cambian, así que el factor de área es n².",
                "En un dibujo 1:50, 4 cm representan 200 cm reales. Un área dibujada de 4 cm² representa 4 × 50² = 10.000 cm² reales.",
                _scale,
            ),
            Lesson(
                "semejanza", "Comprueba la semejanza de figuras",
                "Identifica lados correspondientes y usa la razón lineal o la relación de áreas.",
                "Las figuras semejantes conservan su forma. Sus lados correspondientes guardan una misma razón. En dos triángulos, dos pares de lados proporcionales y su ángulo comprendido igual permiten justificar la semejanza.",
                "Un triángulo de 3 cm de base y 4 cm de altura se amplía por un factor de 2. Su base pasa a 6 cm, la altura a 8 cm y el área se multiplica por 4.",
                _similarity,
            ),
            Lesson(
                "volumen-y-capacidad", "Relaciona volumen y capacidad",
                "Calcula el volumen interior y elige una unidad útil para comunicarlo.",
                "Para un prisma de base rectangular, multiplica largo por ancho para hallar el área de base y luego por la altura. Una capacidad de 1 dm³ equivale a 1 L.",
                "Un depósito rectangular de 5 dm × 4 dm × 3 dm tiene 60 dm³ de volumen interior. Lleno hasta el borde, su capacidad es 60 L.",
                _volume,
            ),
        ),
    ),
    (
        "maestria", "argumentacion", "Justifica comparaciones",
        "Evalúa afirmaciones usando bases de comparación, muestras y contraejemplos.",
        (
            Lesson(
                "cambio-absoluto-y-relativo", "Distingue cambio absoluto y relativo",
                "Compara incrementos conservando la cantidad de referencia.",
                "Un grupo puede sumar más unidades y al mismo tiempo crecer menos en porcentaje. Cuando se comparan dos porcentajes, la resta se expresa en puntos porcentuales. El cambio relativo usa el porcentaje inicial como base.",
                "Una asistencia pasa de 20 % a 30 %. La diferencia es de 10 puntos porcentuales. El aumento relativo es 10/20 = 50 %.",
                _relative_absolute,
            ),
            Lesson(
                "promedios-ponderados", "Combina grupos con pesos distintos",
                "Calcula una media conjunta dando el peso pertinente a cada grupo.",
                "Los promedios de grupos se combinan recuperando primero las sumas de los datos. Multiplica cada media por su cantidad de observaciones, suma y divide por la cantidad total.",
                "Un grupo de 10 obtiene media de 70 y otro de 30 obtiene 90. La media conjunta es (10 × 70 + 30 × 90) ÷ 40 = 85.",
                _weighted,
            ),
            Lesson(
                "sesgo-muestral", "Evalúa una muestra",
                "Analiza si una muestra respalda una conclusión sobre su población.",
                "Define a quién se quiere representar. Las respuestas de un subgrupo pueden describirlo muy bien y aportar poca información sobre otros grupos. Un diseño de muestra debe considerar cómo selecciona a las personas.",
                "Un colegio quiere identificar los horarios preferidos por todo el alumnado. A partir de una encuesta solo al entrenamiento nocturno puede describir ese grupo. Para estimar la preferencia general necesita cubrir otros horarios.",
                _sampling,
            ),
            Lesson(
                "contraejemplo", "Refuta una regla con un contraejemplo",
                "Comprueba si un caso válido contradice una afirmación universal.",
                "Un contraejemplo cumple las condiciones de la afirmación y contradice lo que predice. Para discutir proporcionalidad puedes verificar si el cociente entre las cantidades cambia de un caso a otro.",
                "Un parque cobra 2.000 COP de base más 3.000 por hora. Una hora cuesta 5.000 y dos horas cuestan 8.000. Esto contradice que duplicar el tiempo siempre duplique el precio.",
                _counterexample,
            ),
            Lesson(
                "cambios-compuestos", "Justifica porcentajes sucesivos",
                "Aplica cambios relativos sobre bases que varían en cada paso.",
                "Cada cambio porcentual se aplica al valor vigente. Representa aumentos y rebajas mediante factores y multiplícalos para obtener el factor acumulado.",
                "Un precio de 100.000 COP crece 20 % y queda en 120.000. Una rebaja posterior de 20 % resta 24.000. El nuevo total es 96.000 y la pérdida con respecto al original es 4 %.",
                _compound_change,
            ),
        ),
    ),
    (
        "maestria", "razonamiento-abstracto", "Modelos y decisiones",
        "Interpreta, compara y combina modelos para tomar decisiones justificadas.",
        (
            Lesson(
                "modelo-lineal", "Predice con un modelo lineal",
                "Usa el ritmo constante para extrapolar y declara el supuesto que lo permite.",
                "Un modelo lineal combina un valor inicial con incrementos iguales por cada unidad. Dentro de los datos, describe ese patrón. Fuera de ellos, la predicción depende de que el ritmo siga siendo el mismo.",
                "Un inventario parte en 12 y sube 3 por semana. En la cuarta semana tendría 24 unidades si la tasa se conserva. La cifra cambia si el abastecimiento deja de ser constante.",
                _linear_model,
            ),
            Lesson(
                "interseccion-de-modelos", "Interpreta el cruce de dos modelos",
                "Relaciona la intersección con una cantidad y un momento compartidos.",
                "Una intersección ocurre cuando la misma entrada produce el mismo resultado en dos modelos. Iguala las expresiones y comprueba el resultado sustituyendo en ambas.",
                "Dos depósitos se modelan con 8 + 2t y 20 − t litros. Al igualarlos, 3t = 12. A los 4 minutos ambos tienen 16 litros.",
                _intersection,
            ),
            Lesson(
                "crecimiento-multiplicativo", "Reconoce crecimiento multiplicativo",
                "Contrasta una razón constante con una diferencia constante.",
                "Cuando cada etapa multiplica por un mismo factor, el total tras varias etapas resulta de elevar ese factor al número de pasos. La diferencia entre dos etapas puede variar aunque la razón se mantenga.",
                "Un esquema comienza con 3 caminos y duplica el total en cada nivel. En tres pasos se obtiene 3 × 2³ = 24 caminos.",
                _geometric_growth,
            ),
            Lesson(
                "maximo-cuadratico", "Encuentra el máximo de un modelo cuadrático",
                "Identifica el vértice y explica la simetría de una parábola que abre hacia abajo.",
                "Una expresión del tipo M − (x − h)² alcanza su mayor valor cuando el cuadrado es cero. En una parábola simétrica con raíces conocidas, su eje pasa por el punto medio de ellas.",
                "Q(x) = 16 − (x − 3)² alcanza 16 cuando x = 3. Los puntos x = 2 y x = 4 dan 15 porque ambos están a una unidad del eje.",
                _quadratic,
            ),
            Lesson(
                "composicion-de-funciones", "Combina reglas en el orden correcto",
                "Identifica qué resultado se convierte en entrada de la siguiente función.",
                "Componer funciones significa usar la salida de una como entrada de otra. En un problema de precios, especifica qué costos cambia un descuento y cuáles se agregan después.",
                "Para un subtotal de 50.000 COP con rebaja de 20 % y envío fijo de 5.000 COP, primero multiplica el subtotal por 0,8. Luego suma el envío. El total es 45.000 COP.",
                _composition,
            ),
        ),
    ),
)


def _math_visuals(lesson_id: str) -> list[dict]:
    if lesson_id == "fracciones-equivalentes":
        return [{
            "id": "igualdad-de-fracciones",
            "type": "formula",
            "tex": r"\frac{3}{4}=\frac{3\times3}{4\times3}=\frac{9}{12}",
            "spoken": "Tres cuartos es igual a nueve doceavos porque se multiplican ambos términos por tres.",
        }]
    if lesson_id == "lectura-de-registros":
        return [{
            "id": "visitas-por-dia",
            "type": "table",
            "caption": "Visitas registradas en una biblioteca escolar",
            "headers": ["Día", "Visitas"],
            "rows": [["Lunes", "14"], ["Martes", "17"], ["Miércoles", "10"]],
        }]
    if lesson_id == "punto-de-equilibrio":
        return [{
            "id": "dos-tarifas",
            "type": "chart",
            "title": "Costo de dos planes de impresión",
            "kind": "line",
            "xLabel": "Cantidad",
            "yLabel": "Costo (COP)",
            "labels": ["0", "2", "4", "6", "8"],
            "series": [
                {"name": "Plan A", "values": [0, 3000, 6000, 9000, 12000]},
                {"name": "Plan B", "values": [3000, 5000, 7000, 9000, 11000]},
            ],
            "description": "El plan A parte de cero y crece más rápido. Ambos cuestan nueve mil pesos con seis unidades.",
        }]
    if lesson_id == "semejanza":
        return [{
            "id": "triangulos-en-dos-escalas",
            "type": "diagram",
            "title": "La misma figura en dos escalas",
            "description": "Un triángulo de base 3 y altura 4, junto a uno de base 6 y altura 8.",
            "caption": "Duplicar base y altura cuadruplica el área.",
            "width": 310,
            "height": 150,
            "primitives": [
                {"kind": "polygon", "points": [[20, 115], [65, 115], [20, 55]], "filled": True, "tone": "blue"},
                {"kind": "polygon", "points": [[150, 125], [240, 125], [150, 5]], "filled": True, "tone": "orange"},
                {"kind": "label", "at": [42, 135], "text": "3 cm", "tone": "blue", "align": "center"},
                {"kind": "label", "at": [32, 82], "text": "4 cm", "tone": "blue", "align": "start"},
                {"kind": "label", "at": [194, 140], "text": "6 cm", "tone": "orange", "align": "center"},
                {"kind": "label", "at": [163, 55], "text": "8 cm", "tone": "orange", "align": "start"},
            ],
        }]
    if lesson_id == "crecimiento-multiplicativo":
        return [{
            "id": "dos-patrones",
            "type": "chart",
            "title": "Un crecimiento por suma y otro por multiplicación",
            "kind": "line",
            "xLabel": "Paso",
            "yLabel": "Cantidad",
            "labels": ["0", "1", "2", "3"],
            "series": [
                {"name": "Sumar 3", "values": [3, 6, 9, 12]},
                {"name": "Multiplicar por 2", "values": [3, 6, 12, 24]},
            ],
            "description": "Ambos patrones arrancan en tres y llegan a seis. Después el patrón multiplicativo crece más rápido.",
        }]
    return []


_DIFFICULTY = {
    "cimentacion": ("base", "base", "aplicacion"),
    "relacion": ("aplicacion", "aplicacion", "transferencia"),
    "maestria": ("aplicacion", "transferencia", "transferencia"),
}


def build() -> list[dict]:
    """Genera cada lección con tres familias y tres rondas reproducibles."""
    lessons = []
    for phase, block_id, block_title, block_summary, block_lessons in _BLOCKS:
        for lesson in block_lessons:
            questions = []
            for round_index in range(3):
                for operation, question in enumerate(lesson.questions(round_index)):
                    options = question["options"]
                    if not isinstance(options, list):
                        raise TypeError("Las opciones deben ser una lista.")
                    right = (len(lessons) + len(questions)) % len(options)
                    questions.append({
                        **question,
                        "family": f"mat-{lesson.id}-{question['family']}",
                        "difficulty": _DIFFICULTY[phase][operation],
                        "options": options[-right:] + options[:-right] if right else options,
                        "answerIndex": right,
                    })
            lessons.append({
                "phase": phase,
                "blockId": block_id,
                "blockTitle": block_title,
                "blockSummary": block_summary,
                "id": lesson.id,
                "title": lesson.title,
                "objective": lesson.objective,
                "explanation": lesson.explanation,
                "example": lesson.example,
                "visuals": _math_visuals(lesson.id),
                "questions": questions,
            })
    return lessons
