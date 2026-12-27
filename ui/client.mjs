import React from 'react'
import { installPluginSettings } from './settings-home.js'
import * as workspaces from '../modules/workspaces/client-entry.js'
import * as picker from '../modules/picker/client-entry.js'
import * as router from '../modules/router/client-entry.mjs'
import * as audio from '../modules/audio/client-entry.mjs'

export const inject = ['slots', 'locale']

export function apply(ctx) {
  installPluginSettings(ctx, React)
  for (const feature of [workspaces, picker, router, audio]) {
    ctx.inject(feature.inject, inner => feature.apply(inner))
  }
}
