#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

MODE="all"
for arg in "$@"; do
  case "$arg" in
    --test-only)
      MODE="test"
      ;;
    --skip-tests)
      MODE="run"
      ;;
    -h|--help)
      echo "Usage: ./run.sh [--test-only | --skip-tests]"
      echo "  (default)     Run Maven tests (including 75,000-row timing budgets), then launch Spring Boot app"
      echo "  --test-only   Run mvn test only"
      echo "  --skip-tests  Launch Spring Boot app using config/application.properties without re-running tests"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Run './run.sh --help' for usage." >&2
      exit 1
      ;;
  esac
done

if ! command -v java >/dev/null 2>&1; then
  echo "Error: Java 21+ is required but 'java' was not found on PATH." >&2
  exit 1
fi

JAVA_MAJOR="$(java -version 2>&1 | awk -F '[\".]' '/version/ {print ($2 == 1 ? $3 : $2); exit}')"
if [[ -z "${JAVA_MAJOR}" || "${JAVA_MAJOR}" -lt 21 ]]; then
  echo "Error: Java 21+ is required (detected major version: ${JAVA_MAJOR:-unknown})." >&2
  exit 1
fi

if ! command -v mvn >/dev/null 2>&1; then
  echo "Error: Apache Maven is required but 'mvn' was not found on PATH." >&2
  exit 1
fi

CONFIG_FILE="${SCRIPT_DIR}/config/application.properties"
if [[ ! -f "$CONFIG_FILE" ]]; then
  echo "Error: Missing externalized configuration file: ${CONFIG_FILE}" >&2
  exit 1
fi

if [[ "$MODE" == "all" || "$MODE" == "test" ]]; then
  echo "Running JUnit 5 / @DataJpaTest suite and timing budgets..."
  mvn -B --no-transfer-progress test
fi

if [[ "$MODE" == "all" || "$MODE" == "run" ]]; then
  echo "Starting Personal Finance Tracker with ${CONFIG_FILE}..."
  mvn -B --no-transfer-progress spring-boot:run \
    -Dspring-boot.run.arguments="--spring.config.location=file:${CONFIG_FILE}"
fi
