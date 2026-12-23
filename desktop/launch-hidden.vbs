Set sh = CreateObject("Wscript.Shell")
sh.Run """" & WScript.Arguments(0) & """ hidden", 0, False
