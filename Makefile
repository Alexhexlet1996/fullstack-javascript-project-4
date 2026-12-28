DEBUG ?=
lint:
	npx oxlint .
lint-fix:
	npx oxlint --fix .
format:
	npx prettier --write .
test-coverage:
	npx vitest --coverage
test:
	DEBUG=$(DEBUG) npx vitest --run