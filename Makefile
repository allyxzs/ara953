.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara953 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara953 demo

grafico:
	./bin/ara953 grafico assets/grafico.svg

serve:
	./bin/ara953 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara953 grafico /tmp/ara953-grafico-check.svg
	diff assets/grafico.svg /tmp/ara953-grafico-check.svg
	./bin/ara953 demo > /dev/null
	./bin/ara953 estimar exemplo/cenario.json > /dev/null

clean:
	rm -rf node_modules dist
