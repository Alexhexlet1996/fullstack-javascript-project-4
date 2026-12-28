# Page loader (JS)
[![Actions Status](https://github.com/Alexhexlet1996/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/Alexhexlet1996/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml)

[Бейдж](https://github.com/Alexhexlet1996/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml/badge.svg)

Page Loader is a command-line utility that downloads web pages and saves them to your computer. Along with each page, it also downloads all associated resources (images, stylesheets, and JS files), allowing you to view the page even without an internet connection.

## Stack

- JavaScript

## Installation

```bash
git clone https://github.com/Alexhexlet1996/fullstack-javascript-project-4.git
cd fullstack-javascript-project-4
npm install
```
To run the command globally:

```bash
sudo npm link
```

## Usage

```bash
page-loader --output /tmp https://ru.hexlet.io/courses
```
The --output option specifies the directory where the page
and its resources will be saved. If it is omitted, the files
are saved to the current working directory.

To display the list of available options, run:

```bash
page-loader -h
```
Demo of the package in action

[The program's main operation](https://asciinema.org/a/1vkpxZyNc9nkEoBE)

[Error messages, error code](https://asciinema.org/a/QF1WC17sV9jvFIYg)

## Debugging

The utility uses the [debug](https://www.npmjs.com/package/debug) package
for logging. To enable verbose logging, set the `DEBUG` environment
variable and run:

```bash
DEBUG=page-loader page-loader --output /tmp https://ru.hexlet.io/courses
```
Logging demonstration

[Logging](https://asciinema.org/a/cyf2hIDsoeevVbH7)

