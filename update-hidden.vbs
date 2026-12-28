' Runs update.cmd without showing a console window. Used by the scheduled task.
folder = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
' 0 = hidden window, True = wait, so the task knows when the update has finished
WScript.Quit CreateObject("WScript.Shell").Run("""" & folder & "\update.cmd""", 0, True)
