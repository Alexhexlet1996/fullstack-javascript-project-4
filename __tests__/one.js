import nock from "nock";
import loader from '../src/request.js'
import os from "os"
import path from 'path'
import { beforeEach, afterEach, test } from "vitest";
import fsp from 'node:fs/promises';
import { fixtureHTML, modFixture } from '../__fixtures__/getResponse.js'

let dir = ''
let testPath = ''
let dirImages = ''
const testParameter = 'https://ru.hexlet.io/courses'

beforeEach(async () => {
   dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'page-loader-'))
   testPath = path.resolve(dir, 'ru-hexlet-io-courses.html')
   dirImages = path.resolve(dir, 'ru-hexlet-io-courses_files')
})

test('request', async () => {      // это тест на то, что наша функция возвращает путь до скачанной страницы
    nock('https://ru.hexlet.io')
      .get('/courses')
      .reply(200)
    
    const result = await loader(testParameter, dir)
    expect(result).toBe(testPath)
})

test('fileWriting', async () => {  // это тест на проверку записи содержимого страницы, использую фикстуру html
    nock('https://ru.hexlet.io')
      .get('/courses')
      .reply(200, fixtureHTML)

      await loader(testParameter, dir)
      const result = await fsp.readFile(testPath, 'utf-8')
    expect(result).toBe(modFixture) 

    const listFiles = (await fsp.readdir(dirImages, { withFileTypes: true }))
      .filter((item) => item.isFile())
      .map((item) => item.name
    )
    expect(listFiles).toContain('ru-hexlet-io-assets-professions-nodejs.png')
})

afterEach(async () => {
  nock.cleanAll();
  await fsp.rm(dir, { recursive: true, force: true });
});

