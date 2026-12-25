import axios from "axios";
import fsp from "node:fs/promises";
import path from "path";
import * as cheerio from "cheerio";
import debug from "debug";
import prettier from "prettier"

const log = debug("page-loader");

export default (url, dir = process.cwd(), loadingProcess = () => {}) => {
  const regexpMain = /[^a-zA-Z0-9]+/g;
  const result = url.replace(/http:\/\/|https:\/\//, "").replace(regexpMain, "-");
  const fullPath = path.resolve(dir, result + ".html");

  log("generating the name for the main page %s", fullPath);

  let content = "";
  const dirName = result + "_files/";
  let $;
  
  return fsp
    .mkdir(path.resolve(dir, dirName), { recursive: true })
    .catch((error) => {
      log("Write error %s: code %s, %O", dirName, error.code, error);
      throw Object.assign(new Error("Failed to create directory"), 
        {
          code: error.code,
          path: path.resolve(dir, dirName)
        });
    })
    .then(() => { 
      return axios.get(url)
        .catch((error) => {
        log("Request error %s: code %s, %O", url, error.response?.status ?? error.code, error);
        throw Object.assign(new Error("Error requesting resource"), 
        {
          code: error.code,
          status: error.response?.status,
          path: url
        });
    })
    })
    .then((response) => {
      content = response.data;
      $ = cheerio.load(content);
      const images = $("img, script, link")
        .map((i, el) => {
          const tagName = el.tagName.toLowerCase();
          if (!$(el).attr(obj.dispatcher(tagName))) {
            return () => Promise.resolve();
          }
          const string = $(el).attr(obj.dispatcher(tagName)); // вот тут мы получаем нужный атрибут

          const fullURL = new URL(string, url).href;

          if (new URL(string, url).origin !== new URL(url).origin) {
            //вот тут проверяем его на локальный домен
            return () => Promise.resolve(); // тут же начинаем готовить подготовку имени для замены в HTML
          }
          const noProtocol = fullURL.replace(/http:\/\/|https:\/\//, "");

          const ext = path.extname(noProtocol);
          let baseName; // это у нас расширение
          if (ext === "") {
            baseName = noProtocol.replace(regexpMain, "-") + ".html";
          } else {
            baseName = noProtocol.slice(0, -ext.length).replace(regexpMain, "-") + ext;
          }

          let imgName = `${dirName}${baseName}`; // вот тут получаем строку для замены в HTML

          let fileName = path.resolve(dir, imgName);

          log("constructing a path for writing resources %s", fileName);

          $(el).attr(obj.dispatcher(tagName), imgName);

          return () => {
            loadingProcess(`${fullURL}`);
            return axios
              .get(fullURL, { responseType: "arraybuffer" })
              .catch((error) => {
                log('Request error %s: code %s, %O', fullURL, error.response?.status ?? error.code, error);
                throw Object.assign(new Error("Error requesting resource"),
                  {
                    code: error.code,
                    status: error.response?.status,
                    path: fullURL
                  }
              );
              })
              .then((response) => fsp.writeFile(fileName, response.data)
                .catch((error) => {
                  log('Write error %s: code %s, %O', fileName, error.code, error);
                  throw Object.assign(new Error("File write error"),
                  {
                    code: error.code,
                    path: fileName
                  }
                )
                }))
              .then(() => loadingProcess(`✔ ${fullURL}`))
            
          };
        })
        .get();
      return images.reduce((acc, request) => {
        return acc.then(() => request());
      }, Promise.resolve());
    })
    .then(() => prettier.format($.html(), { parser: "html", printWidth: 200 }))
    .then((formatted) => formatted.replace(/ \/>/g, ">").replace(/\n$/, ""))
    .then((formatted) => fsp.writeFile(fullPath, formatted, "utf-8"))
    .then(() => fullPath);
};

function dispatcher(item) {
  return obj[item];
}

let obj = {
  dispatcher,
  img: "src",
  link: "href",
  script: "src",
};
