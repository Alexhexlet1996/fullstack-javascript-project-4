import nock from "nock";
import loader from "../src/request.js";
import os from "os";
import path from "path";
import { beforeEach, afterEach, test, expect, vi } from "vitest";
import fsp from "node:fs/promises";
import { fixtureHTML, modFixture } from "../__fixtures__/getResponse.js";

let dir = "";
let testPath = "";
let dirImages = "";
const testParameter = "https://ru.hexlet.io/courses";

beforeEach(async () => {
  nock.disableNetConnect();

  dir = await fsp.mkdtemp(path.join(os.tmpdir(), "page-loader-"));
  testPath = path.resolve(dir, "ru-hexlet-io-courses.html");
  dirImages = path.resolve(dir, "ru-hexlet-io-courses_files");
});

test("returnPath", async () => {
  nock("https://ru.hexlet.io")
    .get("/courses")
    .reply(200)
    .get("/assets/professions/nodejs.png")
    .reply(200)
    .get("/assets/application.css")
    .reply(200)
    .get("/packs/js/runtime.js")
    .reply(200);

  const result = await loader(testParameter, dir);
  expect(result).toBe(testPath);
});

test("fileWriting", async () => {
  nock("https://ru.hexlet.io")
    .get("/courses")
    .reply(200, fixtureHTML)
    .get("/assets/professions/nodejs.png")
    .reply(200)
    .get("/assets/application.css")
    .reply(200)
    .get("/courses")
    .reply(200)
    .get("/packs/js/runtime.js")
    .reply(200);

  await loader(testParameter, dir);
  const result = await fsp.readFile(testPath, "utf-8");
  expect(result).toBe(modFixture);

  const listFiles = (await fsp.readdir(dirImages, { withFileTypes: true }))
    .filter((item) => item.isFile())
    .map((item) => item.name);
  expect(listFiles).toContain("ru-hexlet-io-assets-professions-nodejs.png");
});

test("queryTest", async () => {
  nock("https://ru.hexlet.io")
    .get("/courses")
    .reply(200, fixtureHTML)
    .get("/assets/application.css")
    .reply(200)
    .get("/courses")
    .reply(200)
    .get("/assets/professions/nodejs.png")
    .reply(200)
    .get("/packs/js/runtime.js")
    .reply(200);

  const testFunc = vi.fn();
  await loader(testParameter, dir, testFunc);

  const calls = testFunc.mock.calls.map(([arg]) => arg);

  expect(calls).toHaveLength(8);

  const resources = [
    "https://ru.hexlet.io/assets/application.css",
    "https://ru.hexlet.io/courses",
    "https://ru.hexlet.io/assets/professions/nodejs.png",
    "https://ru.hexlet.io/packs/js/runtime.js",
  ];

  resources.forEach((resource) => {
    expect(calls.filter((call) => call === resource)).toHaveLength(1);
    expect(calls.filter((call) => call === `✔ ${resource}`)).toHaveLength(1);

    const started = calls.indexOf(resource);
    const finished = calls.indexOf(`✔ ${resource}`);
    expect(finished).toBeGreaterThan(started);
  });

  expect(nock.isDone()).toBe(true);
});

test("request error test", async () => {
  let fakeDomain = "https://i-dont-exist-at-all.com";
  nock(fakeDomain).get("/test-page.html").reply(404);

  await expect(loader(`${fakeDomain}/test-page.html`, dir)).rejects.toThrow(
    "Error requesting resource",
  );
});

test("directory error", async () => {
  // вот этот тест нужно дописать
  let fakePath = path.join(dir, "fakefile.html");
  await fsp.writeFile(fakePath, "x");
  await expect(loader(testParameter, fakePath)).rejects.toThrow(
    "Failed to create directory",
  );
});

test("write error check", async () => {
  nock("https://ru.hexlet.io")
    .get("/courses")
    .reply(200, fixtureHTML)
    .get("/courses")
    .reply(200)
    .get("/assets/professions/nodejs.png")
    .reply(200)
    .get("/assets/application.css")
    .reply(200)
    .get("/packs/js/runtime.js")
    .reply(200);

  const writeError = Object.assign(new Error("permission denied"), {
    code: "EACCES",
  });
  vi.spyOn(fsp, "writeFile").mockRejectedValue(writeError);

  await expect(loader(testParameter, dir)).rejects.toThrow("File write error");
});

afterEach(async () => {
  nock.cleanAll();
  nock.enableNetConnect();
  vi.restoreAllMocks();
  await fsp.rm(dir, { recursive: true, force: true });
});
