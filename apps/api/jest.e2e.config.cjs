// e2e contra un Postgres real (DATABASE_URL). Ver README: "Pruebas e2e de la API".
module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: "test",
  testRegex: ".*\\.e2e-spec\\.ts$",
  transform: { "^.+\\.(t|j)s$": "ts-jest" },
  moduleNameMapper: { "^(\\.{1,2}/.*)\\.js$": "$1" },
  testEnvironment: "node",
  testTimeout: 30000,
};
