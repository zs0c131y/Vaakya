#!/usr/bin/env node

const { spawn } = require('node:child_process')

const env = { ...process.env }

// The image is built before deployment. Starting it must not rebuild pages:
// that delays health checks and makes runtime startup depend on build tooling.
exec(process.argv.slice(2).join(' ')).catch((error) => {
  console.error(error)
  process.exitCode = 1
})

function exec(command) {
  const child = spawn(command, { shell: true, stdio: 'inherit', env })
  return new Promise((resolve, reject) => {
    child.on('exit', code => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`${command} failed rc=${code}`))
      }
    })
  })
}
