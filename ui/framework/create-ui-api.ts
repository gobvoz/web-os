/**
 * UI API Factory
 * Creates the UI component API that is provided to applications via api.ui
 */

import type { UIApi } from '@sdk/types/ui-api';
import { Stack } from '../toolkit/Stack';
import { Box } from '../toolkit/Box';
import { Container } from '../toolkit/Container';
import { Input } from '../toolkit/Input';
import { Button } from '../toolkit/ButtonComponent';
import { Text } from '../toolkit/Text';
import { Icon } from '../toolkit/Icon';
import { Card } from '../toolkit/Card';
import { Separator } from '../toolkit/Separator';

/**
 * Creates UI API for application sandbox
 * This function binds all UI components to the UIApi interface
 */
export function createUIApi(): UIApi {
  return {
    // Layout components
    Stack,
    Box,
    Container,
    Separator,

    // Form components
    Input,
    Button,

    // Display components
    Text,
    Icon,
    Card,
  };
}
