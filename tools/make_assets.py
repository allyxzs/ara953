#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) a partir da saída
REAL de `./bin/ara953 demo` — latência, energia e variantes parseados
na hora. Cena: relógio de bolso de latão com engrenagens, ponteiros e
medidor de bateria, ao lado da caderneta de variantes."""
import math
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
L, A = 820, 460
FD = "/usr/share/fonts/truetype/dejavu/"


def fonte(nome, tam):
    return ImageFont.truetype(FD + nome, tam)


SERIF_B = lambda t: fonte("DejaVuSerif-Bold.ttf", t)  # noqa: E731
SERIF = lambda t: fonte("DejaVuSerif.ttf", t)  # noqa: E731
SERIF_I = lambda t: fonte("DejaVuSerif.ttf", t)  # noqa: E731
MONO = lambda t: fonte("DejaVuSansMono.ttf", t)  # noqa: E731

LATAO = (176, 138, 62)
LATAO_ESC = (110, 82, 31)
MARFIM = (246, 236, 212)
TINTA = (74, 52, 25)
VERMELHO = (163, 59, 46)
VERDE = (62, 107, 79)


def ler_demo():
    saida = subprocess.run([str(RAIZ / "bin" / "ara953"), "demo"],
                           capture_output=True, text=True, check=True, cwd=RAIZ).stdout
    dados = {
        "lat": float(re.search(r"latencia_ms_por_token: ([\d.]+)", saida).group(1)),
        "ener": float(re.search(r"energia_j_por_token: ([\d.]+)", saida).group(1)),
        "tps": float(re.search(r"throughput_total_tokens_por_segundo: ([\d.]+)", saida).group(1)),
        "total_j": float(re.search(r"energia_total_j: ([\d.]+)", saida).group(1)),
        "recomendada": re.search(r"variante_recomendada: (.+)", saida).group(1).strip(),
        "variantes": [],
    }
    for m in re.finditer(r"- (.+?) \| latencia ([\d.]+) ms/token .*?\| energia ([\d.]+) J/token",
                         saida):
        if m.group(1).startswith("batch ") and len(dados["variantes"]) >= 6:
            break
        dados["variantes"].append({"nome": m.group(1), "lat": float(m.group(2)),
                                   "ener": float(m.group(3))})
    dados["variantes"] = dados["variantes"][:6]
    if len(dados["variantes"]) != 6:
        sys.exit(f"demo inesperada: {len(dados['variantes'])} variantes parseadas")
    return dados


def engrenagem(d, cx, cy, raio, dentes, angulo, cor):
    pontos = []
    for i in range(dentes * 4):
        r = raio if i % 4 in (1, 2) else raio * 0.78
        a = angulo + i * math.pi / (dentes * 2)
        pontos.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    d.polygon(pontos, fill=cor, outline=LATAO_ESC)
    d.ellipse([cx - raio * 0.42, cy - raio * 0.42, cx + raio * 0.42, cy + raio * 0.42],
              fill=MARFIM, outline=LATAO_ESC, width=2)
    d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=LATAO_ESC)


def angulo_log(valor, minimo, maximo):
    t = (math.log10(max(minimo, min(maximo, valor))) - math.log10(minimo)) / \
        (math.log10(maximo) - math.log10(minimo))
    return math.radians(-125 + t * 250 - 90)


def cena(dados, giro=0.0, reveladas=6, bateria_frac=None):
    img = Image.new("RGB", (L, A), (58, 42, 26))
    d = ImageDraw.Draw(img, "RGBA")
    for x in range(0, L, 122):  # tábuas da mesa
        d.line([(x, 0), (x, A)], fill=(44, 31, 18), width=4)
    for y in range(0, A, 9):
        d.line([(0, y), (L, y)], fill=(0, 0, 0, 22), width=1)
    d.text((30, 16), "ARA 953 · Inferência Eficiente", font=SERIF_B(24), fill=MARFIM)
    d.text((30, 48), "relógio de bolso — estimativa rotulada, não é benchmark",
           font=SERIF_I(13.5), fill=(227, 207, 159))

    # corrente, argola e coroa
    cx, cy, r = 205, 262, 152
    for i in range(15):
        a = math.pi + i * math.pi / 14
        x = cx + 128 * math.cos(a)
        y = 118 + 52 * math.sin(a)
        d.ellipse([x - 5, y - 5, x + 5, y + 5], outline=(201, 162, 77), width=3)
    d.ellipse([cx - 24, 78, cx + 24, 126], outline=LATAO, width=8)
    for i in range(7):
        d.rectangle([cx - 34 + i * 10, 118, cx - 28 + i * 10, 140], fill=LATAO, outline=LATAO_ESC)
    # caixa e mostrador
    d.ellipse([cx - r - 8, cy - r + 6, cx + r + 8, cy + r + 22], fill=(0, 0, 0, 90))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=LATAO, outline=LATAO_ESC, width=4)
    d.ellipse([cx - r + 20, cy - r + 20, cx + r - 20, cy + r - 20],
              fill=MARFIM, outline=LATAO_ESC, width=3)
    for i in range(12):
        a = i * math.pi / 6
        x1, y1 = cx + (r - 34) * math.cos(a), cy + (r - 34) * math.sin(a)
        x2, y2 = cx + (r - 24) * math.cos(a), cy + (r - 24) * math.sin(a)
        d.line([(x1, y1), (x2, y2)], fill=LATAO_ESC, width=3)
    for texto, dx, dy in [("XII", 0, -104), ("III", 104, 0), ("VI", 0, 104), ("IX", -104, 0)]:
        d.text((cx + dx, cy + dy), texto, font=SERIF_B(17), fill=TINTA, anchor="mm")
    engrenagem(d, cx - 66, cy - 52, 40, 9, giro, (201, 162, 77))
    engrenagem(d, cx + 62, cy + 46, 32, 8, -giro * 1.3, (201, 162, 77))
    engrenagem(d, cx + 70, cy - 66, 24, 8, giro * 1.7, (201, 162, 77))
    d.text((cx, cy - 76), "ARA · 953", font=SERIF(13), fill=(122, 92, 46), anchor="mm")
    # ponteiros: vermelho latência, verde energia (varrem com o giro no gif)
    varredura = min(1.0, giro / 2.2) if giro else 1.0
    for valor, minimo, maximo, comp, cor, largura in [
            (dados["ener"], 0.05, 10, 82, VERDE, 8),
            (dados["lat"], 5, 500, 112, VERMELHO, 6)]:
        a = math.radians(-215) + (angulo_log(valor, minimo, maximo) - math.radians(-215)) * varredura
        d.line([(cx, cy), (cx + comp * math.cos(a), cy + comp * math.sin(a))],
               fill=cor, width=largura)
    d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=LATAO, outline=LATAO_ESC, width=3)
    # submostrador de bateria: folga do orçamento de 600 J da demo
    folga = max(0.0, 1 - dados["total_j"] / 600) if bateria_frac is None else bateria_frac
    bx, by = cx - 62, cy + 82
    d.rounded_rectangle([bx - 12, by - 22, bx + 136, by + 34], radius=10,
                        fill=(253, 246, 224, 235), outline=LATAO, width=2)
    d.text((bx + 62, by - 12), "BATERIA · ORÇAMENTO", font=MONO(9.5),
           fill=(122, 92, 46), anchor="mm")
    d.rectangle([bx, by, bx + 112, by + 16], outline=TINTA, width=2)
    d.rectangle([bx + 114, by + 4, bx + 120, by + 12], fill=TINTA)
    cor_bat = VERDE if folga >= 0.2 else VERMELHO
    largura_carga = 108 * folga
    x = bx + 2
    while x < bx + 2 + largura_carga:
        d.rectangle([x, by + 2, min(x + 10, bx + 110), by + 14], fill=cor_bat)
        x += 13
    d.text((bx + 62, by + 26), f"{dados['total_j']:.0f}/600 J · sobram {folga * 100:.0f}%",
           font=MONO(10), fill=TINTA, anchor="mm")

    # caderneta de variantes
    px, py, pw = 408, 92, 382
    d.rounded_rectangle([px + 5, py + 7, px + pw + 5, py + 322], radius=12, fill=(0, 0, 0, 80))
    d.rounded_rectangle([px, py, px + pw, py + 322], radius=12, fill=MARFIM, outline=LATAO, width=5)
    d.text((px + pw / 2, py + 24), "CADERNETA DE VARIANTES", font=SERIF_B(15),
           fill=TINTA, anchor="mm")
    d.text((px + 18, py + 48),
           f"base: {dados['lat']:.2f} ms/token · {dados['ener']:.4f} J/token · {dados['tps']:.0f} tok/s",
           font=MONO(11.5), fill=(122, 92, 46))
    y = py + 74
    for v in dados["variantes"][:reveladas]:
        destaque = v["nome"] == dados["recomendada"]
        if destaque:
            d.rounded_rectangle([px + 12, y - 4, px + pw - 12, y + 30], radius=7,
                                fill=(62, 107, 79, 36), outline=VERDE, width=2)
        d.text((px + 20, y), v["nome"], font=SERIF_B(13.5) if destaque else SERIF(13.5), fill=TINTA)
        d.text((px + pw - 20, y), f"{v['lat']:.2f} ms · {v['ener']:.4f} J",
               font=MONO(12), fill=VERDE if destaque else TINTA, anchor="ra")
        y += 34
    if reveladas >= 6:
        d.text((px + 20, y + 2), f"recomendada: {dados['recomendada']}",
               font=SERIF_B(14), fill=VERDE)
    d.text((30, A - 30),
           "ponteiro vermelho = latência · verde = energia · engrenagens no ritmo dos tokens/s · 127.0.0.1:9530",
           font=MONO(12), fill=(227, 207, 159))
    return img


def main():
    dados = ler_demo()
    cena(dados).save(RAIZ / "assets" / "print.png")
    folga_final = max(0.0, 1 - dados["total_j"] / 600)
    quadros = []
    for i in range(12):
        giro = i / 11 * 2.4
        reveladas = min(6, 1 + i // 2)
        bateria = 1 - (1 - folga_final) * (i / 11)
        quadros.append(cena(dados, giro=giro, reveladas=reveladas, bateria_frac=bateria))
    quadros[0].save(RAIZ / "assets" / "demo.gif", save_all=True,
                    append_images=quadros[1:], duration=420, loop=0)
    print("assets gerados: print.png e demo.gif (12 quadros)")


if __name__ == "__main__":
    main()
