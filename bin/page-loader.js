#!/usr/bin/env node

import { Command } from "commander"
import loader from '../src/request.js'

const program = new Command()

program
  .name("page-loader")
  .argument('<URL>')
  .description("Page loader utility")
  .version("1.0.0")
  .option("-o, --output [dir]", 'output directory (default: "/home/user/fullstack-javascript-project-4")', process.cwd())
  .action((url, options) => {
    loader(url, options.Output).then((content) => console.log(content))
  })

  program.parse(process.argv)